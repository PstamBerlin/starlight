#!/bin/sh
# Draws the site's pictures with the real menu (~/aurora-os, only read): shots.sh <a folder to work in, with photo.png>
# The pictures land in <folder>/out; tools/pictures.py makes them small for img/.
set -e
H=$(cd "$(dirname "$0")/.." && pwd); U=${STARLIGHT:-$HOME/aurora-os/BananaLinux}/ui; W=${1:?a folder to work in}
T=$U/../system/rootfs/usr/share/banana/themes/aurora; mkdir -p "$W/out" "$W/o"
F="-std=c++17 -O2 -I$U/src -I$U/rnds/include -I$U/third_party -I/opt/homebrew/opt/freetype/include/freetype2 -I/opt/homebrew/opt/zstd/include -DHAVE_ZSTD"
O=$(sed -n 's/^tests\/aurora-menu-test:.*OBJ_DIR)\/,\([^)]*\)).*/\1/p' "$U/Makefile")
sed "s|\"../third_party/|\"$U/third_party/|" "$H/tools/shots.cpp" > "$W/o/shots.cpp"
n=0
for o in $O; do
	c=$U/${o%.o}.cpp; t=$W/o/$(echo "${o%.o}" | tr / _).o
	[ "$t" -nt "$c" ] && continue
	clang++ $F -c "$c" -o "$t" &
	n=$((n + 1)); [ $((n % 3)) = 0 ] && wait
done
wait
clang++ $F -o "$W/shots" "$W/o/shots.cpp" "$W"/o/*.o -L/opt/homebrew/opt/freetype/lib -lfreetype -L/opt/homebrew/opt/zstd/lib -lzstd -lz -lpthread
"$W/shots" "$T" "$U/../system/rootfs/usr/share/aurora/games" "$T/music" "$W/photo.png" "$W/" "$W/out/"
