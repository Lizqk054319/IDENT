// Łączy IDENT z odpalonym Spotify przez sterowanie multimediami Windowsa (bez konta i logowania).
// Wejście: linie poleceń (toggle, next, prev, seek <ms>, vol <0-100>). Wyjście: linie JSON.
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <initguid.h>
#include <windows.h>
#include <roapi.h>
#include <winstring.h>
#include <inspectable.h>
#include <asyncinfo.h>
#include <mmdeviceapi.h>
#include <audiopolicy.h>
#include <tlhelp32.h>
#include <objidl.h>
#include <string>
#include <vector>
#include <deque>
#include <mutex>
#include <thread>
#include <atomic>
#include <cstdio>
#include <cmath>
#include <algorithm>
typedef boolean WBool;
#define M(name, ...) virtual HRESULT STDMETHODCALLTYPE name(__VA_ARGS__) = 0
struct AsyncOp : IInspectable { M(putCompleted, void*); M(getCompleted, void**); virtual HRESULT STDMETHODCALLTYPE GetResults(void*) = 0; };
struct VectorView : IInspectable { M(GetAt, UINT32, void**); M(Size, UINT32*); };
struct Controls;
struct PlaybackInfo : IInspectable { M(GetControls, Controls**); M(Status, INT32*); };
struct Controls : IInspectable { M(Play, WBool*); M(Pause, WBool*); M(Stop, WBool*); M(Record, WBool*); M(FastForward, WBool*); M(Rewind, WBool*); M(Next, WBool*); M(Previous, WBool*); M(ChUp, WBool*); M(ChDown, WBool*); M(Toggle, WBool*); M(Shuffle, WBool*); M(Repeat, WBool*); M(Rate, WBool*); M(Position, WBool*); };
struct Timeline : IInspectable { M(Start, INT64*); M(End, INT64*); M(MinSeek, INT64*); M(MaxSeek, INT64*); M(Position, INT64*); M(Updated, INT64*); };
struct StreamRef : IInspectable { M(OpenReadAsync, AsyncOp**); };
struct Props : IInspectable { M(Title, HSTRING*); M(Subtitle, HSTRING*); M(AlbumArtist, HSTRING*); M(Artist, HSTRING*); M(Album, HSTRING*); M(TrackNo, INT32*); M(Genres, void**); M(TrackCount, INT32*); M(Type, void**); M(Thumbnail, StreamRef**); };
struct Session : IInspectable {
  M(AppId, HSTRING*); M(PropsAsync, AsyncOp**); M(GetTimeline, Timeline**); M(GetPlayback, PlaybackInfo**); M(Play, AsyncOp**); M(Pause, AsyncOp**); M(Stop, AsyncOp**); M(Record, AsyncOp**); M(FastForward, AsyncOp**); M(Rewind, AsyncOp**);
  M(Next, AsyncOp**); M(Previous, AsyncOp**); M(ChUp, AsyncOp**); M(ChDown, AsyncOp**); M(Toggle, AsyncOp**); M(Repeat, INT32, AsyncOp**); M(Rate, double, AsyncOp**); M(Shuffle, WBool, AsyncOp**); M(Seek, INT64, AsyncOp**);
};
struct Manager : IInspectable { M(Current, Session**); M(Sessions, VectorView**); };
struct ManagerStatics : IInspectable { M(RequestAsync, AsyncOp**); };
static const GUID IID_ManagerStatics = {0x2050c4ee, 0x11a0, 0x57de, {0xae, 0xd7, 0xc9, 0x7c, 0x70, 0x33, 0x82, 0x45}};
typedef HRESULT(WINAPI *CreateStreamFn)(IUnknown*, REFIID, void**);

template <class T> struct P { T* p = nullptr; P() {} P(const P&) = delete; P& operator=(const P&) = delete; ~P() { reset(); } void reset() { if (p) { p->Release(); p = nullptr; } } T** out() { reset(); return &p; } T* operator->() { return p; } operator bool() const { return p; } };
static bool wait(AsyncOp* op, DWORD ms) {
  P<IAsyncInfo> i; if (!op || FAILED(op->QueryInterface(IID_IAsyncInfo, (void**)i.out()))) return false;
  for (DWORD t0 = GetTickCount();;) { AsyncStatus s; if (FAILED(i->get_Status(&s))) return false; if ((int)s == 1) return true; if ((int)s != 0) return false; if (GetTickCount() - t0 > ms) { i->Cancel(); return false; } Sleep(8); }
}
static std::string utf8(const wchar_t* w, int n) { if (n <= 0) return ""; int k = WideCharToMultiByte(CP_UTF8, 0, w, n, 0, 0, 0, 0); std::string s(k, 0); WideCharToMultiByte(CP_UTF8, 0, w, n, &s[0], k, 0, 0); return s; }
static std::string take(HSTRING h) { UINT32 n = 0; const wchar_t* w = WindowsGetStringRawBuffer(h, &n); std::string s = utf8(w, (int)n); WindowsDeleteString(h); return s; }
static std::string js(const std::string& s) { std::string o = "\""; char b[8]; for (unsigned char c : s) { if (c == '"' || c == '\\') { o += '\\'; o += c; } else if (c < 32) { snprintf(b, 8, "\\u%04x", c); o += b; } else o += c; } return o + "\""; }
static std::string b64(const std::vector<BYTE>& d) { static const char* A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; std::string o; o.reserve(d.size() * 4 / 3 + 4); for (size_t i = 0; i < d.size(); i += 3) { unsigned v = d[i] << 16 | (i + 1 < d.size() ? d[i + 1] << 8 : 0) | (i + 2 < d.size() ? d[i + 2] : 0); o += A[v >> 18]; o += A[v >> 12 & 63]; o += i + 1 < d.size() ? A[v >> 6 & 63] : '='; o += i + 2 < d.size() ? A[v & 63] : '='; } return o; }
static void line(const std::string& s) { std::string o = s + "\n"; DWORD w; HANDLE h = GetStdHandle(STD_OUTPUT_HANDLE); const char* p = o.data(); DWORD left = (DWORD)o.size(); while (left) { if (!WriteFile(h, p, left, &w, 0)) ExitProcess(0); p += w; left -= w; } }
static std::string lower(std::string s) { for (auto& c : s) c = (char)tolower((unsigned char)c); return s; }

static std::vector<DWORD> spotifyPids() { std::vector<DWORD> v; HANDLE h = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0); if (h == INVALID_HANDLE_VALUE) return v; PROCESSENTRY32W e; e.dwSize = sizeof e; if (Process32FirstW(h, &e)) do { if (!_wcsicmp(e.szExeFile, L"Spotify.exe")) v.push_back(e.th32ProcessID); } while (Process32NextW(h, &e)); CloseHandle(h); return v; }
// Głośność Spotify w mikserze Windowsa; set < 0 = tylko odczyt. Zwraca -1, gdy Spotify nic jeszcze nie grało.
static int volume(const std::vector<DWORD>& pids, int set) {
  int res = -1; P<IMMDeviceEnumerator> en; if (pids.empty() || FAILED(CoCreateInstance(__uuidof(MMDeviceEnumerator), 0, CLSCTX_ALL, __uuidof(IMMDeviceEnumerator), (void**)en.out()))) return -1;
  P<IMMDeviceCollection> col; UINT n = 0; if (FAILED(en->EnumAudioEndpoints(eRender, DEVICE_STATE_ACTIVE, col.out())) || FAILED(col->GetCount(&n))) return -1;
  for (UINT i = 0; i < n; i++) { P<IMMDevice> d; P<IAudioSessionManager2> m; P<IAudioSessionEnumerator> s; int k = 0; if (FAILED(col->Item(i, d.out())) || FAILED(d->Activate(__uuidof(IAudioSessionManager2), CLSCTX_ALL, 0, (void**)m.out())) || FAILED(m->GetSessionEnumerator(s.out())) || FAILED(s->GetCount(&k))) continue;
    for (int j = 0; j < k; j++) { P<IAudioSessionControl> c; P<IAudioSessionControl2> c2; P<ISimpleAudioVolume> v; DWORD pid = 0; if (FAILED(s->GetSession(j, c.out())) || FAILED(c->QueryInterface(__uuidof(IAudioSessionControl2), (void**)c2.out())) || FAILED(c2->GetProcessId(&pid)) || std::find(pids.begin(), pids.end(), pid) == pids.end() || FAILED(c->QueryInterface(__uuidof(ISimpleAudioVolume), (void**)v.out()))) continue;
      if (set >= 0) { v->SetMasterVolume(set / 100.f, 0); if (set > 0) v->SetMute(FALSE, 0); } float f = 0; BOOL mute = FALSE; if (SUCCEEDED(v->GetMasterVolume(&f))) { v->GetMute(&mute); res = std::max(res, mute ? 0 : (int)std::lround(f * 100)); } } }
  return res;
}
static bool cover(StreamRef* r, CreateStreamFn mk, std::vector<BYTE>& out) {
  P<AsyncOp> op; P<IUnknown> ras; P<IStream> st; if (!r || !mk || FAILED(r->OpenReadAsync(op.out())) || !wait(op.p, 2500) || FAILED(op->GetResults(ras.out())) || !ras || FAILED(mk(ras.p, IID_IStream, (void**)st.out()))) return false;
  BYTE b[16384]; ULONG n = 0; out.clear(); while (SUCCEEDED(st->Read(b, sizeof b, &n)) && n) { out.insert(out.end(), b, b + n); if (out.size() > 4000000) return false; } return out.size() > 100;
}
int main() {
  std::mutex mx; std::deque<std::string> q;
  std::thread([&] { std::string s; char b[256]; DWORD n; HANDLE h = GetStdHandle(STD_INPUT_HANDLE); while (ReadFile(h, b, sizeof b, &n, 0) && n) for (DWORD i = 0; i < n; i++) { if (b[i] == '\n') { std::lock_guard<std::mutex> l(mx); q.push_back(s); s.clear(); } else if (b[i] != '\r' && s.size() < 60) s += b[i]; } ExitProcess(0); }).detach();
  RoInitialize(RO_INIT_MULTITHREADED);
  CreateStreamFn mk = nullptr; if (HMODULE m = LoadLibraryExW(L"shcore.dll", 0, LOAD_LIBRARY_SEARCH_SYSTEM32)) mk = (CreateStreamFn)(void*)GetProcAddress(m, "CreateStreamOverRandomAccessStream");
  static const wchar_t cls[] = L"Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager"; HSTRING name; WindowsCreateString(cls, (UINT32)wcslen(cls), &name);
  P<ManagerStatics> st; P<Manager> man; HRESULT hr = RoGetActivationFactory(name, IID_ManagerStatics, (void**)st.out()); if (SUCCEEDED(hr)) { P<AsyncOp> op; hr = st->RequestAsync(op.out()); if (SUCCEEDED(hr)) hr = wait(op.p, 5000) ? op->GetResults(man.out()) : E_FAIL; }
  if (!man) { char b[80]; snprintf(b, 80, "{\"error\":\"smtc\",\"code\":\"%08lx\"}", (unsigned long)hr); line(b); }
  std::string last, track; int coverTries = 0; DWORD lastSend = 0, coverAt = 0, volAt = 0; int vol = -1; std::vector<DWORD> pids; DWORD pidAt = 0;
  for (;;) {
    std::deque<std::string> cmds; { std::lock_guard<std::mutex> l(mx); cmds.swap(q); }
    DWORD now = GetTickCount(); if (!pidAt || now - pidAt > 2000 || !cmds.empty()) { pids = spotifyPids(); pidAt = now | 1; }
    P<Session> ses;
    if (man) { P<VectorView> v; UINT32 n = 0; if (SUCCEEDED(man->Sessions(v.out())) && v && SUCCEEDED(v->Size(&n))) for (UINT32 i = 0; i < n && !ses; i++) { P<Session> s; HSTRING h = 0; if (SUCCEEDED(v->GetAt(i, (void**)s.out())) && s && SUCCEEDED(s->AppId(&h)) && lower(take(h)).find("spotify") != std::string::npos) { ses.p = s.p; s.p = nullptr; } } }
    for (auto& c : cmds) {
      P<AsyncOp> op; int x = 0; long long ms = 0;
      if (sscanf(c.c_str(), "vol %d", &x) == 1) { vol = volume(pids, std::min(100, std::max(0, x))); volAt = now; }
      else if (ses) { if (c == "toggle") ses->Toggle(op.out()); else if (c == "next") ses->Next(op.out()); else if (c == "prev") ses->Previous(op.out()); else if (sscanf(c.c_str(), "seek %lld", &ms) == 1 && ms >= 0) ses->Seek(ms * 10000, op.out()); if (op) wait(op.p, 1500); last.clear(); }
    }
    if (!volAt || now - volAt > 1500) { vol = volume(pids, -1); volAt = now | 1; }
    std::string o = std::string("{\"running\":") + (pids.empty() && !ses ? "false" : "true"); std::string key; StreamRef* thumb = nullptr; P<Props> pr;
    if (ses) {
      P<AsyncOp> op; std::string title, artist, album; if (SUCCEEDED(ses->PropsAsync(op.out())) && wait(op.p, 1500) && SUCCEEDED(op->GetResults(pr.out())) && pr) { HSTRING h = 0; if (SUCCEEDED(pr->Title(&h))) title = take(h); h = 0; if (SUCCEEDED(pr->Artist(&h))) artist = take(h); h = 0; if (SUCCEEDED(pr->Album(&h))) album = take(h); pr->Thumbnail(&thumb); }
      INT32 status = 0; WBool can = 0; P<PlaybackInfo> pi; if (SUCCEEDED(ses->GetPlayback(pi.out())) && pi) { pi->Status(&status); P<Controls> ct; if (SUCCEEDED(pi->GetControls(ct.out())) && ct) ct->Position(&can); }
      INT64 pos = 0, end = 0, start = 0, up = 0; P<Timeline> tl; if (SUCCEEDED(ses->GetTimeline(tl.out())) && tl) { tl->Start(&start); tl->End(&end); tl->Position(&pos); tl->Updated(&up); if (status == 4 && up > 0) { FILETIME f; GetSystemTimeAsFileTime(&f); INT64 d = ((INT64)f.dwHighDateTime << 32 | f.dwLowDateTime) - up; if (d > 0 && d < 36000000000LL) pos += d; } if (end > 0 && pos > end) pos = end; }
      key = title + "\n" + artist + "\n" + album; char b[160]; snprintf(b, 160, ",\"playing\":%s,\"canSeek\":%s,\"pos\":%lld,\"dur\":%lld", status == 4 ? "true" : "false", can ? "true" : "false", (long long)((pos - start) / 10000), (long long)((end - start) / 10000));
      if (!title.empty()) o += ",\"title\":" + js(title) + ",\"artist\":" + js(artist) + ",\"album\":" + js(album) + b;
    }
    o += ",\"vol\":" + std::to_string(vol) + "}"; if (o != last || now - lastSend > 5000) { line(o); last = o; lastSend = now; }
    if (key != track) { track = key; coverTries = 6; coverAt = now + 350; }
    if (thumb) { if (coverTries > 0 && (int)(now - coverAt) >= 0) { std::vector<BYTE> d; coverTries--; coverAt = now + 900; if (cover(thumb, mk, d)) { coverTries = 0; line("{\"cover\":\"data:" + std::string(d[0] == 0x89 ? "image/png" : "image/jpeg") + ";base64," + b64(d) + "\",\"for\":" + js(key) + "}"); } } thumb->Release(); }
    for (int i = 0; i < 10; i++) { { std::lock_guard<std::mutex> l(mx); if (!q.empty()) break; } Sleep(40); }
  }
}
