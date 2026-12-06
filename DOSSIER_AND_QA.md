# AN-V1.1｜案卷資料、翻譯品質與獨立驗收規格

本文件和 SPEC.md 同為施工契約。不得以填滿欄位、測試通過、LLM 自評來冒充原典或學術通過。首批實作以本規格建立最小可執行驗證器；不另造管控平台，不把原網站 R9 verifier 搬入本庫。

## 1. 唯一資料結構與狀態
路徑均相對本庫根目錄：inventory.tsv（逐書號主索引）、seed-cases.tsv（線索不是證據）、dossiers/（每群一份結構化正規資料）、scripts/verify.mjs（或等效 Python，無需 API key 的 offline validator）、tests/（固定真實正例及單變量負例）、reader/（由 dossier 生成，非手工第二份真相）、qa/（必要審查收據）。可調整檔名但必維持一份 canonical data，記明實際命令；避免製造大量空資料與管理文件。
inventory 每列：book_id（例 PDF-AN3.101）、collection/number、group_pdf_range、exact_pdf_start/end（未知空）、vagga、within_vagga_number、pts_locator、canonical_ids（多對多以逗號或單一 JSON 陣列，格式全庫一致）、group_id、inventory_state、research_state、translation_state、review_state、publication_scope、work_owner、expected_base_sha、dossier、blocker。初始骨架每列 NOT_MAPPED、NOT_STARTED、NOT_STARTED、NOT_RUN、PENDING；group_pdf_range 只是集的頁面範圍，不等於該經精確頁。對一個重複組填同 group_id，對每個成員映射實際 UID 和變量；不得把未知標 N/A 掩蓋。
狀態分軸：
- inventory_state: NOT_MAPPED / MAPPED / MAPPING_BLOCKED；MAPPED 必有精確頁、原典映射或明示文獻失佚原因。
- research_state: NOT_STARTED / SEARCHING / ALIGNING / DISPOSITIONED / ACCESS_BLOCKED；DISPOSITIONED 要有搜尋紀錄、見證與逐段裁決或明確無合格來源理由。
- translation_state: NOT_STARTED / DRAFT / READY_FOR_REVIEW / REWORK / ACCEPTED / NOT_APPLICABLE（無 CORE）；ACCEPTED 必有獨立段落審查，非發版。
- review_state: NOT_RUN / NEEDS_INDEPENDENT_REVIEW / FAIL / PASS / BLOCKED；PASS 不等於真人或發布。
- publication_scope: CORE / PENDING / EXTERNAL / EXCLUDED / MIXED（只作整案彙總，逐段必四類之一）；MIXED 不能整篇進讀本。
如有其他合理狀態以不降低門檻的方式記在同一契約；禁止新增「看過」「已生成」充當 verified。沒有精確來源不可入 CORE。PENDING 不能在 reader 主線，研究層亦需遵守憲法及權利。

### Dossier 的必要欄位（資料合約）
1. group_id、book_ids、title_editorial_zh、canonical_mappings（每書號/PDF頁、品、品內號、PTS、根文 ID、分合關係、開頭與結尾定位、mapping_basis）、search_log（date, database, query, result, access/error, next_step）、existing_r9_refs（immutable SHA, claim/evidence ID, reuse_limit）、rights、work_status。
2. witnesses[]：witness_id、source_kind(SUTTA/VINAYA)、title、canonical_id、language、collection、edition、publisher_or_repo、version_commit_or_edition、blob_or_hash、url、locator_start/end、transmission_key、transmission_basis、independence_status（CONFIRMED/UNRESOLVED/DEPENDENT）、access（FULLTEXT_CHECKED/PRIMARY_CHECKED/PARTIAL_WITNESS/CATALOG_ONLY/ACCESS_BLOCKED 等沿用 R9 語意）、extent、rights、source_retrieved_at、quote_mode（VERBATIM_CANON/SCHOLARLY_TRANSCRIPTION/REFERENCE_ONLY）、normalization、source_segment_ids。見證本人語義，不能靠題名或 URL 推定。對可合法儲存的古文本以已讀固定段落直接擷取；不許發布的文字存精確指標及雜湊、在合法環境複核。
3. units[]：unit_id（不重複、不可漂移）、order、claim_precise_zh、witness_links[]（witness_id、精確段落 ID/卷頁欄行、可合法原文/指標、實際比較文字的 hash、逐本自譯、對應範圍、relation、support、negative_or_missing）、common_scope、variants（差異、缺段、破損、無法讀取、推復分開）、independence_evidence、scope_status、scope_reason、reader_zh（只有 CORE 才有共同正文；其他 null）、translation_notes（語法/選詞/省略/編者補字理由，無後期註疏教義）、source_links、review_result。
4. story_structure：人物、場景、行為、發言者、因果、數目、限制、結局及各本順序；每項對應 unit_id。讀本須涵蓋合格全部重要項，單本獨有部分清楚標出研究差異。不把不存在的過場硬補入正文。
5. repetition_mapping：來源原始省略標記、模板定位、變量與其位置、實際展開依據、每書號反查、是否原文真實逐字或編者展開。任何展開都不得聲稱逐字原文。對原文本身有疑異的模板不做未核展開。
6. reviews[]：reviewer_id/role（不冒用真人名）、independent、source_readback_refs、reviewed_sha_or_blob、unit_ids、criteria_results、exact_defects（段號、錯字/語義問題、原文依據、修復要求）、decision、date。任一稿件或見證版本改變時重審受影響單元，不沿用舊 PASS。只有本工作包生成時的版本/雜湊真正可核才記，不為了格式填假值。

## 2. 逐段學術與翻譯驗收（不可抽樣替代）
Q 對每個 CORE unit 直接讀固定原文及前後文，逐段比較兩條獨立見證；先寫獨立理解，再對照候選 reader_zh。判定：
- A1 版本與原文精確：實際固定 hash、段落、首尾、語種對應；未取得全文的部分明示，不假裝全文。古漢語原文和現代白話分離。
- A2 共同性：不是只比語詞、經名；同傳承多譯不重計；結構、命題、肯否及限制相符；獨立性、來源爭議如實標明。
- A3 完整性：逐本原文分段列表與 coverage map 無靜默缺漏；差異、缺段、矛盾及反證都有處置。保護故事因果、譬喻、問答、說話者、語義與條件；非共有的細節不可成為主線。編者標題與推譯另標。
- A4 文字忠實：讀者不用佛學辭典；自然臺灣繁體；不新增或縮掉論證、語氣/否定、數量、時限及出家/在家對象。無後期註疏、論書補義、現代心理學或個人信念代替原義；神異敘事僅依文本及限制呈現。白話仍須回映 exact segment。
- A5 權利與可複核：每個實質主張有就地精確來源；原典/各本翻譯/共同白話/現代說明清楚分層；不複製關則富及其他未授權現代譯文、校本整本。
Critical：虛構原文、錯經或錯段、無獨立見證即CORE、後期污染、漏掉主要因果/否定/限制、將待查發布、權利侵害。Major：故事核心遺失、含混詞義造成理解錯誤、差異未標或無法回查。Minor：不影響語義的標點、排版、風格。Critical/Major 零未修復才可 ACCEPTED；minor 記錄並修正。任何 AI 自評不得替代獨立 reviewer 實際讀回。不存在實際獨立 reviewer 就保留 NEEDS_INDEPENDENT_REVIEW。

## 3. Deterministic QA 需求（首批實作 scripts/verify.mjs 或同等可執行工具）
本庫初始化已實作 --bootstrap、--inventory、--self-test（結構基線及清冊負例），實際CI依同SHA讀回。--sources、--admission、--render 仍須以首批真實案卷實作；目前明確非零退出，不能宣稱已通過。以下為後續完整驗收的強制介面。建議標準 Node/Python、避免新增依賴。驗證器讀真正資料，不只查字詞、數量；來源可機讀時按指定固定版本實際對比段落。離線檢查已取合法原文快照/可回讀 hash；線上 refresh 另測，禁止因離線就虛報 source checked。工具應失敗回傳非零與精確 error code，測試每一條負例的特定錯誤。
- coverage：索引 1..627、1..479、1..352 主鍵唯一且全覆蓋；MAPPED 映射、頁碼、群 ID 合法；每個案卷/書號/來源/段/審查雙向可追溯；重複文本不重計；未核骨架可驗為骨架但不能通過 release-candidate coverage。
- source：固定原文段落對比、hash、實際版本/anchor、語種；別名指向須由原文驗證；禁止摘要作 verbatim、錯經錯段、後期來源、無權利大段複製。記錄未取、source quote_mode、核對範圍。
- admission：每個 CORE unit 至少兩條合格不同 transmission_key 且有獨立性理由、實讀實質對應；有來源 ID 不代表支持，實質語義仍由 Q 判定。PENDING/EXCLUDED/EXTERNAL 不得成經文主線；研究層僅依憲法允許材料及權利。
- translation：所有 reader_zh 對應 unit ID/語義/來源，完整 story_structure、repetition_mapping，未接受稿及待查不得冒充 accepted；生成頁逐段與正規資料一致，無 JS/JS 搜尋結果、索引、下載版均不能洩漏未入選文字。
- re-generation：同資料重建輸出完全一致；無重複錨點、死鏈、錯誤返回、不同版本讀本混用；讀者能直接定位研究對讀，再返回原文閱讀位置。資料輸出 UTF-8，不以外部網路為閱讀必要條件。
- negative tests：從「已完整合格的真實 fixture」僅改一個值或一段（非故意漏無關欄位），確認預期錯誤碼：改一字原文、改 source locator、改為別經原文、保留同源兩譯冒充獨立、只見目錄冒充實讀、把單本獨有故事或不相應教義標 CORE、把後期注釋注入、篡改 PDF 編號映射/少一書號、漏掉否定或重要條件/對話/數目、將 PENDING 去標籤寫入正文、偽造省略展開、未審稿改 accepted、改稿後沿用審查 hash、禁止權利材料出現在發布包。語意缺漏不能僅以機器黑名單保證，另由 Q 使用這些實際變異稿作盲審。每例須為特定原因被拒絕；保留合法正例可通過。
- 執行命令約定：接手者建立後記錄 node scripts/verify.mjs --inventory、--sources、--admission、--render、--self-test（或實際等價指令）；在未實作前列 NOT_RUN。從已實作的結構基線接續，首批完成 pilot 實質原典與准入檢查後逐步擴大，不為增加測試數而空轉。
- 本庫獨立 CI 應驗證真實清冊、來源准入、審查、生成與負例；不繼承原網站九項專用 QA、Pages 或同步腳本，也不將其成功計入本案。基礎骨架與完整研究／產品驗收分開，未實作的 gate 一律 NOT_RUN 或明確拒絕。專用 CI 使用 pull_request、push、只讀最小權限，不部署、不使用 secrets；任何合併、正式出版、真人及真機批准仍保留。提交後讀 actual jobs；CI 未觸發不得視為PASS。

## 4. 閱讀產品驗收
閱讀版不是遊戲硬塞選擇題；目標是有趣、好讀、可追溯的書，若做互動則僅增實際比較（切換不同傳本、展開對讀、返回段落、搜尋詞與章節）、不偽裝佛法考試或以互動完成代替閱讀。主線無JS仍完整可閱讀，研究資料展開與對照可用語義 HTML；手機320px起可重排，正文預設20px、可28px及瀏覽器200%縮放，深淺兩主題，正文對比至少4.5:1、大型圖示3:1，觸控目標48px，鍵盤與讀屏、清楚焦點、無水平溢出及遮擋；保留回到經文及索引功能。原文對照在窄屏可上下切換，不用極窄橫向多欄擠字。Chromium/WebKit 於320/390/768/1280及深淺/大字/無JS 測試，實際渲染截圖留 QA（可擴充既有 R9 更嚴門檻，不降低）。不得讓 CSS 隱藏未合格正文但 HTML/JS/下載仍洩漏。
真人理解驗收：建議至少12位無佛學背景讀者、含4位60歲以上，試讀一篇故事、一篇短經／公式、一道差異說明；用開放式複述確認人物、重點、條件及異文界線，抽查能自行找到原典及返回。至少80% 能以自己話複述核心及關鍵限制、75% 能自行找到證據；不能靠提示答案或選擇題灌過。門檻為本次施工設計，不是既有實測。測試保護隱私，記匿名結果、缺陷與實際設備/方法；尚無志願者或實體裝置則 NOT_RUN，不模擬。承接原 AC-17/18 真人與真機要求的實質品質，不降級；本案使用自己的閱讀產品收據，正式出版另獲持有人批准。
 
## 5. 交付收據
每批同 SHA 記 Work-Completed（實際案卷/讀本）、Validation（具體命令、退出碼、fixture、審查者與限制）、Blockers（來源權利/傳承/版本/真人/技術）、Next（未認領的具體經群或缺陷）；CI 與同步實際 run/job 狀態分開記，缺失 NOT_RUN/UNKNOWN，不把別支 CI 充作本批。本庫正式出版批准仍保留，不能以候選接受取代；不依賴原網站批准或修改其發布狀態。
