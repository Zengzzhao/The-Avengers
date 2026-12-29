"""Losslessly split or restore the original Titan ZIP with standard Python 3."""
import argparse
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
NAME = 'Titan_Clean_02.zip'
MANIFEST = HERE / 'manifest.json'
CHUNK = 80 * 1024 * 1024


def part(index):
    return HERE / f'{NAME}.{index:03d}'


def split(source):
    if MANIFEST.exists() or part(1).exists():
        raise FileExistsError('Use an empty directory to create a new set.')
    digest = hashlib.sha256()
    hashes = []
    with source.open('rb') as f:
        while True:
            data = f.read(CHUNK)
            if not data:
                break
            digest.update(data)
            hashes.append(hashlib.sha256(data).hexdigest())
            with part(len(hashes)).open('xb') as out:
                out.write(data)
    info = dict(bytes=source.stat().st_size, sha256=digest.hexdigest(), parts=hashes)
    MANIFEST.write_text(json.dumps(info, indent=2) + '\n', encoding='utf-8')


def restore(destination):
    info = json.loads(MANIFEST.read_text(encoding='utf-8'))
    digest = hashlib.sha256()
    with destination.open('xb') as out:
        try:
            for index, expected in enumerate(info['parts'], 1):
                data = part(index).read_bytes()
                if hashlib.sha256(data).hexdigest() != expected:
                    raise ValueError(f'Corrupt part {index}')
                digest.update(data)
                out.write(data)
            if out.tell() != info['bytes'] or digest.hexdigest() != info['sha256']:
                raise ValueError('ZIP verification failed')
        except BaseException:
            out.close()
            destination.unlink()
            raise
    print('Verified', destination, digest.hexdigest())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--split', type=Path, help='input ZIP for initial packaging')
    group.add_argument('--output', type=Path, default=HERE / NAME)
    args = parser.parse_args()
    if args.split:
        split(args.split)
    else:
        restore(args.output)
