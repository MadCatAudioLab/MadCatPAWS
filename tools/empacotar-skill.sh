#!/bin/sh
# Refaz app/public/madcatpaws-mk60.skill a partir de skill/. Rodar sempre que a skill mudar.
cd "$(dirname "$0")/../skill" && rm -f ../app/public/madcatpaws-mk60.skill && zip -qrX ../app/public/madcatpaws-mk60.skill madcatpaws-mk60 -x '*__pycache__*' && unzip -l ../app/public/madcatpaws-mk60.skill
