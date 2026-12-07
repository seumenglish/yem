# -*- coding: utf-8 -*-
"""대림절 2주차 LEVEL 2 심화 기도문 음원 (make_table_prayer.py 와 같은 목소리 · 같은 빠르기)  2026-12-07
  → assets/xmas/audio/line-l2-1..7.mp3 (한 줄씩) · prayer2-read.mp3 (기도문 전체)"""
import asyncio, numpy as np
from make_table_prayer import voice, save, gap, cat

L2 = ["Dear God,", "Thank You for sending baby Jesus to save us.", "Thank You for this food and for my family.",
      "Like Joseph, help me listen and obey You.", "Please make room for Jesus in my heart.",
      "Bless my friends and my YEM family.", "In Jesus' name I pray. Amen!"]

async def main():
    lines = [await voice('PRAY', t) for t in L2]
    for i, x in enumerate(lines, 1): save(np.concatenate([gap(0.15), x, gap(0.25)]), f'line-l2-{i}')
    save(cat([gap(0.3)] + [np.concatenate([x, gap(1.1)]) for x in lines]), 'prayer2-read')

if __name__ == '__main__':
    asyncio.run(main())
