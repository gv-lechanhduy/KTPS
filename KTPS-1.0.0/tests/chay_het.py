"""Chạy mọi bộ kiểm thử, hai bộ một lúc, in bộ hỏng và tổng điểm. Chạy: python3 chay_het.py [từ lọc tên bộ]"""

import concurrent.futures
import pathlib
import re
import subprocess
import sys

O = pathlib.Path(__file__).resolve().parent


def chay(f):
    try:
        r = subprocess.run([sys.executable, str(f)], capture_output=True, text=True, timeout=600)
    except subprocess.TimeoutExpired as e:  # treo thì tính là hỏng, các bộ khác vẫn chạy tiếp
        ra = e.stdout.decode() if isinstance(e.stdout, bytes) else e.stdout or ''
        r = subprocess.CompletedProcess(e.cmd, 1, ra + '\nHỎNG quá 600 giây chưa xong', '')
    diem = re.findall(r'^(\d+)/(\d+) đạt', r.stdout, re.M)
    return f.name, r, tuple(map(int, diem[-1])) if diem else (0, 1)


if __name__ == '__main__':
    loc = sys.argv[1] if len(sys.argv) > 1 else ''
    bo = [f for f in sorted(O.glob('kiem_*.py')) if loc in f.name]
    dat = tong = hong = 0
    with concurrent.futures.ThreadPoolExecutor(2) as nhom:
        for ten, r, (a, b) in nhom.map(chay, bo):
            dat, tong = dat + a, tong + b
            if a == b and not r.returncode:
                continue
            hong += 1
            print(f'{ten}: {a}/{b}')
            print('\n'.join(x[:600] for x in r.stdout.split('\n') if x.startswith(('HỎNG', '     '))) or r.stderr[-1500:])
    print(f'{len(bo)} bộ, {hong} bộ hỏng, {dat}/{tong} đạt')
    sys.exit(1 if hong else 0)
