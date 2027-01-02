# Quaderns, canonical Markdown exports

Generate a new, non-existing staging overlay from the previous release tree (develop 9634c940aba20344f57e1af024061ed08428d101) and nine reviewed files named Quaderns_i_candidata.md through Quaderns_ix_candidata.md.

    python3 scripts/la_pestana_export/export_quaderns.py --base BASE --source INPUT --stage STAGE

Requires Python 3, PyYAML, lxml, ReportLab, Pandoc, Poppler, DejaVu fonts and XeLaTeX. The companion STAGE-proof contains local verification evidence. Do not publish these logs. A missing TeX toolchain is a blocker for TeX compilation; --skip-tex-check reports NOT_RUN and is not full verification. The PDFs use the versioned ReportLab template; TeX compilation is independently checked. The Markdown body remains canonical. Preserve historical immutable releases; apply new stage overlays to the previous site only after editorial and technical review. Run existing Node tests and post-build download verification. Reproducibility requires the same versions of all dependencies and fonts.
