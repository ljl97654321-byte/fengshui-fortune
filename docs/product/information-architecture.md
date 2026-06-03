# Information Architecture — 知命 (Fengshui Fortune)

## Page Map

```
├── 首页 (Home)
│   ├── 八字测算 → Bazi Form → Report Detail
│   ├── 每日运势 → Daily Fortune
│   └── 姻缘合盘 → Compatibility Form → Report Detail
├── 报告 (Reports)
│   ├── Filter: 全部 / 八字 / 每日 / 合盘
│   └── Report Detail
├── 我的 (Profile)
│   ├── 出生信息
│   ├── 报告统计
│   ├── 免责声明 → Disclaimer Page
│   └── 意见反馈
└── 免责声明 (Disclaimer)
```

## Navigation

- Bottom Tabs: 首页, 报告, 我的
- Stack navigation for forms, report detail, disclaimer
- Tab switching for main sections

## User Flows

1. **First-time user**: Home → select module → fill birth info → generate report → view report
2. **Returning user**: Home → view recent report → go to daily fortune → see today's reading
3. **Compatibility**: Home → Compatibility Form → fill both profiles → generate → view report
4. **Report history**: Reports tab → filter → tap report → view detail → share poster
5. **Profile management**: Profile tab → edit birth info → view stats → feedback
