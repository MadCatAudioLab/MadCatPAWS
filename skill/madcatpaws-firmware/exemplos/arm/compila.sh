#!/bin/sh
# So para quem muda o C: refaz ../../assets/patch-arm.o. A pessoa que porta nao precisa de compilador.
set -e
D=$(cd "$(dirname "$0")"; pwd); T=$(mktemp -d); cp $D/alvo.h $D/ganchos.S $T; for f in taphold ajustes sticky mouse luz; do cp $D/../ae64-pro/$f.c $T; done; cd $T
for f in taphold ajustes sticky mouse luz; do clang --target=thumbv7em-none-eabi -mcpu=cortex-m4 -mfloat-abi=soft -Oz -ffreestanding -fno-builtin -fno-asynchronous-unwind-tables -fno-unwind-tables -Wall -Wno-incompatible-library-redeclaration -c $f.c -o $f.o; done
clang --target=thumbv7em-none-eabi -mcpu=cortex-m4 -c ganchos.S -o g.o
printf 'SECTIONS{ .text 0 : { *(.text*) } .rodata 0 : { *(.rodata*) } }' > l.ld
ld.lld -r -T l.ld *.o -o p.o; llvm-objcopy --strip-debug --remove-section=.comment --remove-section=.ARM.attributes p.o $D/../../assets/patch-arm.o; llvm-size $D/../../assets/patch-arm.o; llvm-readelf -r $D/../../assets/patch-arm.o | awk '{print $3}' | sort | uniq -c; llvm-nm -u $D/../../assets/patch-arm.o | tr '\n' ' '
