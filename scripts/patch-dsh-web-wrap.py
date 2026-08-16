import glob
import os
import shutil
import sys
import time

RULES = [
    {
        'name': 'titleRow wrap',
        'final': '.wSkVaW_titleRow{align-items:center;gap:0;min-height:32px;display:flex;flex-wrap:wrap;row-gap:6px}',
        'old': [
            '.wSkVaW_titleRow{align-items:center;gap:0;min-height:32px;display:flex}',
            '.wSkVaW_titleRow{align-items:center;gap:0;min-height:32px;display:flex;flex-wrap:wrap;row-gap:6px}',
        ],
    },
    {
        'name': 'titleCluster wrap',
        'final': '.wSkVaW_titleCluster{flex:1;align-items:center;gap:10px;min-width:0;display:flex;flex-wrap:wrap;row-gap:6px}',
        'old': [
            '.wSkVaW_titleCluster{flex:1;align-items:center;gap:10px;min-width:0;display:flex}',
        ],
    },
    {
        'name': 'headerActions shrink and wrap',
        'final': '.wSkVaW_headerActions{flex:0 1 auto;max-width:100%;align-items:center;gap:8px;display:flex;flex-wrap:wrap;row-gap:6px}',
        'old': [
            '.wSkVaW_headerActions{flex:none;align-items:center;gap:8px;display:flex}',
            '.wSkVaW_headerActions{flex:none;align-items:center;gap:8px;display:flex;flex-wrap:wrap;row-gap:6px}',
        ],
    },
    {
        'name': 'headerUtilities shrink and wrap',
        'final': '.wSkVaW_headerUtilities{flex:0 1 auto;max-width:100%;align-items:center;gap:8px;margin-left:20px;display:flex;flex-wrap:wrap;row-gap:6px}',
        'old': [
            '.wSkVaW_headerUtilities{flex:none;align-items:center;gap:8px;margin-left:20px;display:flex}',
            '.wSkVaW_headerUtilities{flex:none;align-items:center;gap:8px;margin-left:20px;display:flex;flex-wrap:wrap;row-gap:6px}',
        ],
    },
    {
        'name': 'composer row wrap',
        'final': '.uV2eYG_row{justify-content:space-between;align-items:center;gap:12px;min-width:0;padding:2px 8px 6px;display:flex;container-type:inline-size;flex-wrap:wrap;row-gap:8px}',
        'old': [
            '.uV2eYG_row{justify-content:space-between;align-items:center;gap:12px;min-width:0;padding:2px 8px 6px;display:flex;container-type:inline-size}',
            '.uV2eYG_row{justify-content:space-between;align-items:center;gap:12px;min-width:0;padding:2px 8px 6px;display:flex;container-type:inline-size;flex-wrap:wrap;row-gap:8px}',
        ],
    },
    {
        'name': 'composer tools shrink and wrap',
        'final': '.uV2eYG_tools{flex:0 1 auto;max-width:100%;gap:16px;flex-wrap:wrap;row-gap:8px}',
        'old': [
            '.uV2eYG_tools{gap:16px}',
            '.uV2eYG_tools{gap:16px;flex-wrap:wrap;row-gap:8px}',
        ],
    },
    {
        'name': 'composer modes shrink and wrap',
        'final': '.uV2eYG_modes{flex:0 1 auto;max-width:100%;gap:12px;flex-wrap:wrap;row-gap:8px}',
        'old': [
            '.uV2eYG_modes{gap:12px}',
            '.uV2eYG_modes{gap:12px;flex-wrap:wrap;row-gap:8px}',
        ],
    },
    {
        'name': 'composer trailing shrink and wrap',
        'final': '.uV2eYG_trailing{flex:0 1 auto;max-width:100%;justify-content:flex-end;gap:12px;flex-wrap:wrap;row-gap:8px}',
        'old': [
            '.uV2eYG_trailing{flex:none;gap:12px}',
            '.uV2eYG_trailing{flex:none;gap:12px;flex-wrap:wrap;row-gap:8px}',
        ],
    },
    {
        'name': 'composer select truncation',
        'final': '.uV2eYG_select{max-width:220px;min-width:0;overflow:hidden;text-overflow:ellipsis;height:28px;',
        'old': [
            '.uV2eYG_select{max-width:220px;height:28px;',
        ],
    },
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

    changed = 0
    missing = []
    for rule in RULES:
        if rule['final'] in s:
            continue
        applied = False
        for old in rule['old']:
            if old in s:
                s = s.replace(old, rule['final'])
                changed += 1
                applied = True
                break
        if not applied:
            missing.append(rule['name'])

    if changed == 0:
        print('All rules are already applied.')
        return 0

    bak = path + '.bak-' + time.strftime('%Y%m%d-%H%M%S')
    shutil.copy2(path, bak)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)
    print('Patched:', path)
    print('Applied rules:', changed)
    print('Backup:', bak)
    if missing:
        print('Not found (DSH may have changed):')
        for m in missing:
            print('  -', m)
    print('Refresh DSH Web in the sidebar (or restart dsh web) to apply.')
    return 0


def main():
    if len(sys.argv) > 1:
        candidates = [sys.argv[1]]
    else:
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
