# -*- coding: utf-8 -*-
"""Zonalar bölməsi arxivdədir (Hüseynin qərarı, 07.12): menyudan çıxarılır, kod saxlanılır.
Geri qaytarmaq üçün build.sh-dən patch_nozones-u silmək kifayətdir."""
import sys
for p in sys.argv[1:]:
    s = open(p, encoding="utf-8").read()
    a = '  ["zones", ["s_map", "s_duty", "s_rules"]],\n'
    if a in s: s = s.replace(a, "")
    open(p, "w", encoding="utf-8").write(s)
print("ok")
