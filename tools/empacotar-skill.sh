#!/bin/sh
# Refaz app/public/madcatpaws-firmware.skill a partir de skill/. Rodar sempre que a skill mudar.
cd "$(dirname "$0")/../skill" && rm -f ../app/public/madcatpaws-firmware.skill && zip -qrX ../app/public/madcatpaws-firmware.skill madcatpaws-firmware -x '*__pycache__*' && unzip -l ../app/public/madcatpaws-firmware.skill
