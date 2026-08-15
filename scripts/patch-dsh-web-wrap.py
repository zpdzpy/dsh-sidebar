import glob
import os
import shutil
import sys
import time

PAIRS = [
    (
        '.wSkVaW_titleRow{align-items:center;gap:0;min-height:32px;display:flex}',
        '.wSkVaW_titleRow{align-items:center;gap:0;min-height:32px;display:flex;flex-wrap:wrap;row-gap:6px}',
    ),
    (
        '.wSkVaW_headerActions{flex:none;align-items:center;gap:8px;display:flex}',
        '.wSkVaW_headerActions{flex:none;align-items:center;gap:8px;display:flex;flex-wrap:wrap;row-gap:6px}',
    ),
    (
        '.wSkVaW_headerUtilities{flex:none;align-items:center;gap:8px;margin-left:20px;display:flex}',
        '.wSkVaW_headerUtilities{flex:none;align-items:center;gap:8px;margin-left:20px;display:flex;flex-wrap:wrap;row-gap:6px}',
    ),
    (
        '.uV2eYG_row{justify-content:space-between;align-items:center;gap:12px;min-width:0;padding:2px 8px 6px;display:flex;container-type:inline-size}',
        '.uV2eYG_row{justify-content:space-between;align-items:center;gap:12px;min-width:0;padding:2px 8px 6px;display:flex;container-type:inline-size;flex-wrap:wrap;row-gap:8px}',
    ),
    (
        '.uV2eYG_tools{gap:16px}',
        '.uV2eYG_tools{gap:16px;flex-wrap:wrap;row-gap:8px}',
    ),
    (
        '.uV2eYG_modes{gap:12px}',
        '.uV2eYG_modes{gap:12px;flex-wrap:wrap;row-gap:8px}',
    ),
    (
        '.uV2eYG_trailing{flex:none;gap:12px}',
        '.uV2eYG_trailing{flex:none;gap:12px;flex-wrap:wrap;row-gap:8px}',
    ),
]


def find_candidates():
    home = os.path.expanduser('~')
    pattern = os.path.join(
        home,
        '.npm',
        '_npx',
        '*',
        'node_modules',
        '@deepseek-ai',
        'dsh-client-ui-conversation',
        'lib',
        'client.js',
    )
    return sorted(glob.glob(pattern), key=os.path.getmtime, reverse=True)


def patch(path):
    with open(path, encoding='utf-8') as f:
        s = f.read()

    missing = []
    changed = 0
    for old, new in PAIRS:
        n = s.count(old)
        if n == 0:
            missing.append(old[:60])
        else:
            s = s.replace(old, new)
            changed += n

    if missing:
        print('Some patterns were not found (already patched or DSH changed):')
        for m in missing:
            print('  -', m)
        if changed == 0:
            print('Nothing to do.')
            return 2

    bak = path + '.bak-' + time.strftime('%Y%m%d-%H%M%S')
    shutil.copy2(path, bak)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)
    print('Patched:', path)
    print('Replaced occurrences:', changed)
    print('Backup:', bak)
    print('Refresh DSH Web in the sidebar (or restart dsh web) to apply.')
    return 0


def main():
    candidates = find_candidates()
    if not candidates:
        print('Could not find dsh-client-ui-conversation under ~/.npm/_npx.')
        print('Run npm exec or npx to materialize the DSH package first.')
        return 3
    path = candidates[0]
    print('Using:', path)
    return patch(path)


if __name__ == '__main__':
    sys.exit(main())
