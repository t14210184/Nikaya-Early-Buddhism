# AN-V1.1 Batch 00｜獨立遷移基礎驗證

初始化歷史：舊翻譯分支基準 0af636a5c8568f57b92e08a09915f8cbd8d277bb、舊專用工作包 6d35d776e841e9f1af8815862414dde3fdbeabea；新庫 foundational commit db07911dd41d7964d3b739cf7b8143692f4a1aff。原網站並非本庫施工依賴。此收據只驗證遷移及清冊骨架，非學術驗收。

- 實際從新庫讀回 source manifest、inventory、seed、憲法與原憲法 archive、provenance；執行純 JavaScript 結構函式：{"positions":1458,"counts":{"1":627,"2":479,"3":352},"mapped":0,"accepted":0,"core":0,"seed_cases":11}。
- 實際執行10個單變量清冊負例，全部以預期錯誤拒絕（缺書號、重複、錯ID、非法狀態、假映射、假CORE、未審接受、缺案卷、錯SHA及欄位）。
- 從原庫固定 SHA 的兩個 registry 解析，選出本次三組相關舊研究及六個見證定位；只存合法歷史記錄與來源鏈結，不自動升格。本庫未重讀這六個古代原文。
- 新專用 GitHub Actions 已定義，只讀權限、無部署；同SHA實際 job 待讀回。來源、逐段准入、渲染、學術獨立審查、真人真機 NOT_RUN。--release 一律拒絕。
- 此骨架測試不是完整研究驗收器。接手者應以第一批真實案卷實作 DOSSIER_AND_QA.md 要求的 source/admission/render 與真實學術變異正負例，禁止將未實作 gate 當通過。
- Next: W00/W01 與 W02 並行；先完成實際 AN3.61/MA13、AN3.39/MA117 等六案，提交可閱讀譯稿與獨立審查，按案卷實作逐段驗收。不再重寫遷移文件。
