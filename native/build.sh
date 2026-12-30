#!/bin/sh
# Buduje program pomocniczy (Linux: apt install g++-mingw-w64-x86-64)
cd "$(dirname "$0")" && x86_64-w64-mingw32-g++-posix -std=c++17 -O2 -s -Wall -static -mwindows -DWINVER=0x0A00 -D_WIN32_WINNT=0x0A00 spotify.cpp -o ../src/renderer/native/ident-spotify.exe -lruntimeobject -lole32 -luuid
