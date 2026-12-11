# Audit of the 120 active certificate criteria

Reviewed the catalog in `data.js` against the local metrics, rule guards and AI aggregators in `engine.js`, and the private model criteria in `supabase/functions/ai-pilot/index.ts`. R076 was previously retired. The findings describe qualification logic. Relative frequency requires representative, consented observations, which were unavailable.

## Decisions for Hans

1. Resolve claim and implementation mismatches first. Prioritize R037, R040, R042, R050, R062, R092 and R102. These affect what evidence a certificate says it represents.
2. Consolidate exact duplicates as variants while retaining existing IDs for previously issued certificates and links. Decide whether R095/R096 should be a milestone progression.
3. Approve observation windows and target pass-rate ranges before changing thresholds. Compare by platform, group size, export duration and timestamp precision. For AI rules, measure opportunity coverage and accuracy separately.
4. Decide how keepsakes and easily attained milestones such as R094 should be presented alongside competitive awards.

**Permissive** identifies a plausible easy route to issuance. **Redundant** marks repeated eligibility logic or a strict tier. **Mismatch** marks a difference between published criteria or claim and the implementation. **Coverage** marks a limitation of the evidence or candidate retrieval. **Review** marks a calibration or wording question. All changes below are proposals.

| Rule | Certificate | Published criterion | Finding | Proposed change |
| --- | --- | --- | --- | --- |
| R001 | 세종대왕 | 검사 문장 50개 이상, 정확도 98% 이상 | Mismatch | A finite typo list cannot establish general spelling accuracy. Require dictionary-covered opportunities and describe the limited measurement. Alias R066. |
| R002 | 교통관제사 | ㄱㄱ 단독 메시지 10개 이상, 전체 텍스트의 2% 이상 | Review | Ten stand-alone tokens can come from one burst. Review distinct dates and a text sample floor across Korean platforms. |
| R003 | 파도타기 선수 | 말끝 물결표 메시지 10개 이상, 텍스트의 10% 이상 | Review | Test Unicode tilde variants and exclude pasted URLs or quotations; retain separate style trait. |
| R004 | 물음표 수집가 | 물음표 20개 이상, 적격 참여자 중 최다 | Permissive | One string of repeated question marks can meet the count floor. Compare messages with question marks on distinct dates; alias R116. |
| R005 | 느낌표 확성기 | 느낌표 20개 이상, 적격 참여자 중 최다 | Permissive | One repeated punctuation string can win. Replace character floor with independent exclamation messages or cap contribution per message. |
| R006 | 말끝 롤러코스터 | 혼합 부호 메시지 5개 이상, 텍스트의 2% 이상 | Redundant | R119 is identical. Treat as one mixed-punctuation criterion; test all relevant Unicode punctuation variants. |
| R007 | 웃음을 찾아서 | ㅋ 총 50개 이상, 적격 참여자 중 최다 | Permissive | A single 50-character laugh can qualify. Add independent laugh messages or days; preserve total as a display statistic. |
| R008 | ㅋ 고액 후원자 | 7번과 동일 | Redundant | Exact R007 duplicate. Retain issuance ID for legacy links and treat as an alternate document. |
| R009 | 이 방의 개그맨 | 유효 직접 응답 20개 이상, 웃음 답장 10개 이상, 최다 | Coverage | Direct recipient and laughter need evidence. Audit unrelated adjacent replies and check rate of evaluable candidates before recalibrating the winner. |
| R010 | 투머치토커 | 적격 참여자 중 메시지 수 최다, 100개 이상 | Permissive | 100 repeats the common qualification floor, so an eligible winner is inevitable. Consider room size, minimum share or meaningful lead. |
| R011 | 이 방의 소설가 | 200자 이상 메시지 5개 이상, 텍스트의 5% 이상 | Review | Copied blocks can clear the long-message criterion. Separate original conversational text from pasted/repeated material when attributable. |
| R012 | 알림 폭격기 | 기록 시각 차이 1분 이내, 동일 발신자 연속 텍스트 3개 이상 중 AI 문장 분할 확인 묶음 5회 이상 | Coverage | Long same-author runs can contain a genuine split followed by unrelated text. Propose testing local subruns without double-counting. |
| R013 | 인간 이모티콘 | 이모티콘 메시지 10개 이상, 전체의 15% 이상 | Redundant | R121 is identical. Specify platform stickers/emoticons and keep Unicode inventory R041 separate. |
| R014 | 데이터 무제한 | 사진 10장 이상, 적격 참여자 중 최다 | Review | An album upload can fill the count floor. Normalize platform album representation and consider a distinct-day gate; alias R015. |
| R015 | 사진작가 | 14번과 동일 | Redundant | Exact R014 duplicate. Keep one eligibility rule with alternate presentation. |
| R016 | 데이터 부자 | 사진 20장 이상, 추정 또는 실제 합계 50MB 이상 | Mismatch | Fixed 2 MB/photo turns 50 MB into a 25-photo gate. Prefer actual byte metadata when available; otherwise describe a photo-count milestone. |
| R017 | 대화 잠적 전문가 | 유효 수신 질문 20개 이상, 24시간 미응답 5건 이상 및 25% 이상 | Coverage | Share answered-question evidence with R018/R046 and test follow-ups, ambiguity and right-censored or oversized windows. |
| R018 | 무응답 생존자 | 유효 발신 질문 20개 이상, 24시간 미응답 5건 이상 및 25% 이상 | Coverage | Sender counterpart of R017. Preserve sender perspective, deduplicate the same underlying question and confirm unanswered windows. |
| R019 | 사과문 전문 작성자 | 지연 답장 5건 이상, 사과 포함 3건 이상 | Permissive | Three apologies still pass after many unapologetic delays. Consider a response rate and distinct incidents; distinguish R048/R077. |
| R020 | 시발점 | 세션 시작 10회 이상, 적격 참여자 중 최다 | Redundant | Canonical session-start count for R021/R022; overlaps R078's share criterion. Consider meaningful coverage relative to observed sessions. |
| R021 | 문지기 | 20번과 동일 | Redundant | Exact R020 duplicate. Make the title a variant. |
| R022 | 새벽근무자 | 20번과 동일 (새벽 지표는 참고용) | Mismatch | Identical to R020 despite a dawn title. Rename as a generic variant or measure actual dawn starts. |
| R023 | 침묵 종료 버튼 | 관측 공백 7일 이상 중 최장 공백 직후 최초 발신자 | Review | A truncated export can manufacture a long silence. Preserve observed-gap wording and specify ties and censored endpoints. |
| R024 | 아침 조회 개회사 담당 | 오전 첫 메시지 7일 이상, 활동일의 20% 이상 | Review | Denominator is own active days while numerator is room opening. Compare opportunity-adjusted share and label which one is used. |
| R025 | 주말 개장 담당자 | 주말 첫 메시지 4일 이상, 관측 주말 활동일의 30% 이상 | Review | Fraction uses active room weekend days. Document that definition and test sparse weekend coverage. |
| R026 | 심야 라디오 고정 게스트 | 새벽 활동일 10일 이상, 자격자 중 활동일 대비 새벽 활동일 비율 최다 | Permissive | A 10-day sample can crown a winner at a tiny dawn rate; also sparse active-day profiles can win. Consider ratio floor and observation minimum. |
| R027 | 동물농장 MC | 관련 메시지 10개 이상, 5일 이상 | Coverage | Generic keyword matching can confuse figurative mentions and overlaps R084. Require relevant topic context or group under a single trait. |
| R028 | 분실물 센터 단골 | 서로 다른 분실 사건 3건 이상 | Coverage | Retrieval and one event/session can both miss independent losses and repeat a long-running loss. Adjudicate distinct incidents across sessions. |
| R029 | 인간 온열매트 | 위로·챙김 사건 10건 이상, 5일 이상 | Coverage | Keyword candidate retrieval misses implicit comfort and overlaps R053/R057. Separate initiated care from response to a verified distress opportunity. |
| R030 | 인간 고기압 | 평가 가능한 세션 20개 이상, 긍정 주도 10건 이상 및 50% 이상 | Coverage | Sessions over 12 messages can block all evaluation. Sample without crediting omitted context and validate positive leadership annotations. |
| R031 | 구두약속 채무자 | 서로 다른 약속 5건 이상 | Coverage | Same promise may recur across sessions. Deduplicate by actor, intended action and deadline when evidence supports it. |
| R032 | 단톡방 무급 운영팀장 | 조율 세션 5개 이상, 주도 3개 이상 | Permissive | Three led sessions qualify even if passive in many more. Validate explicit leadership and review leadership rate. |
| R033 | 단톡방 상임 민원인 | 서로 다른 민원 5건 이상 | Coverage | Follow-ups to the same complaint can count as new. Cluster issues across sessions with reviewed examples of actual improvement requests. |
| R034 | 영수증 배분 책임자 | 정산 관련 메시지 10개 이상, 3개 세션 이상 | Coverage | Keyword settlement discussion is broad and overlaps R035/R088/R089. Distinguish administrative participation from opening, paying and calculating. |
| R035 | 계좌 안내 데스크 | 정산 안내 메시지 5개 이상, 3개 세션 이상 | Coverage | A keyword mention is weaker evidence than actionable payment instructions. Require local context without retaining account identifiers. |
| R036 | 최고의 듀오 | 상호 응답 30회 이상인 쌍 중 최다, 3인 이상 단톡 | Mismatch | Adjacent confirmed replies are pooled per pair; one direction can dominate. Require reciprocal directional counts for a mutual-response claim. |
| R037 | 우정 장기 우량고객 | 관측 180일 이상, 양방향 활동월 6개월 이상, 최장 공백 60일 이하 | Mismatch | Active-month set covers either participant, while criterion says both. Count intersection; separately review entitlement after partial export. |
| R038 | 띄어쓰기 정근상 | 사전 지정 띄어쓰기 표현 출현 20회 이상, 정확도 95% 이상 | Review | Twenty repetitions of one fixed expression can pass. Consider unique dictionary entries and retain limited-dictionary wording. |
| R039 | 웃음 출석상 | 웃음 활동일 10일 이상, 적격 참여자 중 최다 | Review | Count of days rewards exposure. Consider eligible active-day percentage as a companion measure and keep separate from laugh volume. |
| R040 | 월간 웃음 최다 실적상 | 완전 관측 월 기준 웃음 메시지 30개 이상, 개인×월 중 최다 | Mismatch | Engine includes partial months. Restrict comparison to full observed months or revise description. |
| R041 | 이모지 도감 완성상 | 고유 유니코드 이모지 20종 이상 | Mismatch | Codepoint-based matching can split composite emoji or treat variants inconsistently. Count normalized grapheme-level emoji sequences. |
| R042 | 오늘의 채팅 폭주상 | 완전 관측일 기준 100개 이상, 개인×일 중 최다 | Mismatch | Engine includes boundary days. Exclude incomplete first/last dates when the rule claims complete observation. |
| R043 | 칼답 마스터 표창장 | 유효 답장 30건 이상, 중앙값 최단 | Coverage | Fastest recorded transition can be tied at minute resolution and need not be a genuine reply. Clarify proxy and review meaningful lead. |
| R044 | 1분 회신 우등상 | 유효 답장 30건 이상, 60초 이내 70% 이상 | Mismatch | Zero or one recorded minute can cover more than 60 actual seconds. Use export precision in wording or exact eligible timestamps. |
| R045 | 통신 지연 최소화 공로상 | 유효 답장 30건 이상, 중앙값 60초 이하 및 90백분위 300초 이하 | Mismatch | Same precision issue as R044; binary strength gives exact-cutoff and far-better recipients the same margin. Report separate median and p90 margins. |
| R046 | 무응답 청정구역 공로상 | 유효 수신 질문 20개 이상, 24시간 내 응답률 95% 이상 | Coverage | Shares evidence with R017; incomplete windows should remain unresolved. Labeled validation should separate acknowledgement from substantive answer. |
| R047 | 대화 재건 불굴의 의지상 | 미응답 경험 5건 이상, 이후 7일 내 재개 3건 이상 | Coverage | Seven-day context becomes unavailable in busy chats; split 24-hour answer check from observed restart candidates and keep right-censoring guard. |
| R048 | 사후 수습 우수상 | 지연 답장 5건 이상, 수습 3건 이상 및 60% 이상 | Coverage | Genuine repair and good-faith late answer are different behaviors. Audit overlap with R019/R077 and define which qualifies. |
| R049 | 해 뜨기 직전 접속상 | 05:00~06:59 메시지 10개 이상, 5일 이상 | Permissive | Five isolated days over a year can qualify. Consider early participation relative to activity days and retain absolute minimum. |
| R050 | 심야 대화문화 보존 공로상 | 새벽까지 이어진 60분 이상 세션 3회 이상, 자격자 중 최다 | Mismatch | A session merely crossing midnight or starting before 07:00 can qualify without extending into the intended dawn window. Specify overlap and evaluate active participation. |
| R051 | 주말 회신 특근상 | 유효 답장 30건 이상, 주말 답장 비율 50% 이상 | Permissive | Weekend activity mix alone can clear 50%. Compare weekend response behavior against weekend opportunity share. |
| R052 | 요일 고정 편성상 | 최초·최종 관측일 사이 월~일 주 8개 이상, 같은 요일이 단독 주간 최다인 주 60% 이상 | Review | Quiet weeks and ties are retained. Require adequate within-week activity to distinguish schedule preference from a repeated lone message. |
| R053 | 정서적 무상지원 공로상 | 지원 기회 5건 이상, 위로 3건 이상 및 60% 이상 | Coverage | Limited to dyads; distinguish distress addressed to recipient from group broadcasts and repeated support for one episode. |
| R054 | 관계 기후 안정화 공로상 | 갈등 후 회복 기여 3건 이상 (명시적 수용 확인) | Coverage | Same conflict can recur over sessions. Link observed conflict, repair and explicit acceptance to a single event. |
| R055 | 감정 투명성 우수상 | 직접 감정 표현 10건 이상, 5일 이상 | Coverage | Anchor patterns miss colloquial emotion; validate first-person self-expression, quoted text and overlapping R029/R057. |
| R056 | 고마움 우편배달상 | 감사 메시지 10건 이상, 5일 이상 | Permissive | Repeated thanks or copied templates can pass. Compare distinct occasions or conversation days, and exclude quotations. |
| R057 | 응원봉 상시 점등상 | 응원 메시지 10건 이상, 5일 이상 | Coverage | A cheer keyword may be sarcasm or formulaic. Distinguish addressed encouragement from generic reactions and R029 care. |
| R058 | 모범 대화시민 표창 | 유효 응답 30건 이상, 맥락 적절률 90% 이상 | Permissive | 90% appropriateness may describe ordinary behavior; plausible non-replies excluded from the denominator can inflate it. Calibrate with labeled direct replies. |
| R059 | 약속 채무 완납 공로상 | 이행 확인 약속 5건 이상, 결과 확인된 약속 중 이행률 90% 이상 | Coverage | Confirmed-only outcomes are vulnerable to visibility bias; silence proves neither outcome. Report outcome coverage and deduplicate promises. |
| R060 | 단톡민 숙원사업 해결 공로상 | 14일 이상 미결 사안 해결 2건 이상 | Coverage | Lexical match can split one schedule issue or merge different issues. Count corroborated distinct sustained matters and observed resolution. |
| R061 | 단체 대화 활성화 공로상 | 3인 이상 참여로 이어진 발화 5건 이상, 서로 다른 세션 | Coverage | Same-session participation establishes association, while “triggers” needs explicit reaction. Review causal wording and corroborating replies. |
| R062 | 단톡방 주간근무상 | 연속 8개 완전 관측 주 이상 활동 | Mismatch | Engine counts partial Sunday-bounded weeks. Align full-week boundaries and consider share of observed weeks after measuring pass rates. |
| R063 | 우정 유지보수 공로상 | 30일 이상 공백 후 재개 2회 이상, 재개 후 양방향 응답 확인 | Coverage | Quick bilateral activity after a gap does not establish continuity. Verify a response to the restart and document what was observable. |
| R064 | 대화 개근상 | 최장 연속 대화일 7일 이상 | Permissive | Any person can keep room streak alive for seven days over a long export. Treat as a milestone or calibrate by observation length and breadth of participation. |
| R065 | 대화자산 복리성장 우수상 | 관측 범위 내 연속 월 6개 이상, 연속 6개월 구간 중 후기 3개월 평균이 초기 3개월 대비 20% 이상 증가 | Permissive | Best rolling window and tiny baseline create large relative gains. Consider baseline volume and window-selection bias; distinguish R097. |
| R066 | 맞춤법 최강자 인증서 | 1번과 동일 | Redundant | Exact R001 duplicate with the same finite spelling coverage. Use one eligibility rule. |
| R067 | 초성 통신 면허증 | 초성 단독 10개 이상, 텍스트의 10% 이상 | Review | ㄱㄱ and other token-specific habits can dominate the general consonant-only trait. Test normalization and compare distinct forms; alias R113. |
| R068 | 감정풍부 인증서 | 문장부호 포함 20개 이상, 텍스트의 40% 이상 | Mismatch | Implementation matches selected punctuation, while wording can imply all punctuation. Publish the measured set and calibrate against ordinary writing. |
| R069 | ㅋ 박사 학위증 | 연속 ㅋ 길이 10자 이상, 적격 참여자 중 최고 | Permissive | One pasted chain can win. Consider repeated independent laugh events while preserving a separate record for longest chain. |
| R070 | 웃음 타율 인증서 | 유효 직접 답장 30건 이상, ㅋ 포함 비율 40% 이상 | Coverage | Share direct-reply evidence with R009; locally count laughter and require enough attributed replies, with clear recipient direction. |
| R071 | 웃음 릴레이 기록증 | 웃음 단독 발화 교대 6회 이상, 쌍별 최장 기록 | Review | Alternating laughter can be coincidental in a long silence. Ensure same short interaction and distinguish it from total laughter rules. |
| R072 | 웃음 추가 주문서 | ㅋ 덩어리 2개 이상인 메시지 5건 이상 | Permissive | Five messages can all come from one burst. Add distinct episode or date coverage and validate token separation. |
| R073 | 밈 제조기 인증서 | 본인이 기록상 최초 사용한 표현 2개 이상, 각각 다른 2인 이상이 재사용 | Coverage | First observed use is not authorship. Verify independent reuse and distinct phrases, with language and participant coverage documented. |
| R074 | 외계인 인증서 | 미등록 표현 10개 이상, 고유명사·외국어·오타 제외, 수동 확인 가능한 후보만 | Coverage | Unknown-word suggestion alone is insufficient. Require external/local dictionary plus human corroboration and a clear multilingual exclusion policy. |
| R075 | 장문 투고 확인서 | 단일 텍스트 300자 이상, 적격 참여자 중 최장 | Permissive | A pasted 300-character block can win. Consider unique authored text evidence or identify this award as longest observed text. |
| R077 | 지각 답장 정상참작 확인서 | 지연 답장 5건 이상, 구체적 설명 3건 이상 및 60% 이상 | Coverage | Distinguish a specific delayed-reply explanation from apology (R019), repair (R048), and repeated excuse (R104). |
| R078 | 선톡 독점 사업자 등록증 | 세션 시작 10회 이상, 전체 세션의 50% 이상 | Review | 50% can be expected in a balanced duo. Evaluate size-aware share or lead and clarify whether duo rooms should qualify. |
| R079 | 새벽감성 인증서 | 새벽 메시지 20개 이상, 전체 메시지의 40% 이상 | Review | 40% already approved. Test high-volume single-night bursts and whether adding spread across days would improve specificity. |
| R080 | 새벽 두 시 출석부 | 02:00~02:59 활동일 5일 이상, 전체 활동일의 20% 이상 | Review | The approved 20% activity-day ratio addresses volume bias. Evaluate sparse-month effects before revising the existing 5-day minimum. |
| R081 | 저녁반 수다 허가증 | 18:00~23:59 메시지 20개 이상, 전체의 50% 이상 | Permissive | A six-hour evening window and 50% may describe normal use. Compare day spread, weekday effects and typical evening exposure. |
| R082 | 애주가 인증서 | 술 관련 메시지 10개 이상, 5일 이상 | Coverage | Alcohol words alone cannot support a drinking habit. Narrow to alcohol conversation or require context and explicit observation. |
| R083 | DJ 인증서 | 음악 관련 메시지 10개 이상, 5일 이상 | Coverage | Music keywords can appear in unrelated content. Test contextual mentions while avoiding a requirement to send links or msg text off-device. |
| R084 | 강아지 목격 일지 | 강아지 관련 언급일 5일 이상 | Permissive | A generic dog keyword on five days can overlap R027. Require clear dog context and decide whether to preserve the narrow variant. |
| R085 | 안부 정기구독증 | 안부 질문 10건 이상, 5일 이상 | Mismatch | Greeting keywords can count statements or farewells for a question criterion. Validate addressed check-ins and exclude routine greetings. |
| R086 | 애정 전선 안정 확인서 | 완전 관측 월 3개 이상, 평가 세션 월별 5개 이상, 매월 긍정 세션 70% 이상 | Coverage | A single unclassifiable session can block the rule across months. Report per-month known opportunities and review the coverage policy. |
| R087 | 장기 미해결 숙원사업 확인서 | 14일 이상 기간에 3회 이상 논의된 미결 사안 1개 이상 | Coverage | Missing resolution is not evidence of ongoing status. Require explicit latest unresolved status and validate lexical topic linkage. |
| R088 | 모임비 계산기 면허증 | 금액+정산 표현 메시지 5개 이상, 3개 세션 이상 | Coverage | Amounts and settlement keywords may co-occur by accident. Verify the amount belongs to the relevant calculation; deduplicate installments. |
| R089 | 정산 시즌 개시 공문 | 정산 시작 3회 이상, 적격 참여자 중 최다 | Mismatch | First keyword mention in a session can be a follow-up rather than the start of settlement. Identify a new settlement episode explicitly. |
| R090 | 단톡방 실세 임명장 | 직접 반응 20건 이상, 반응자 3명 이상, 총 반응 수 최다 (4인 이상 방) | Coverage | Adjacent reaction is only one possible reply. Keep three distinct participants and verify explicit target or measured transition wording. |
| R091 | 말풍선 사원증 | 활동일 10일 이상, 적격 참여자 중 최다 | Permissive | A ranked award can become automatic with one qualifying user. Consider meaningful observed participation and normalized accessible days. |
| R092 | 쌍방 통행 허가증 | 두 사람 간 귀속 가능한 발화 100개 이상, 양측 지분 각각 40~60% | Mismatch | The stated minimum of 100 attributed messages has no explicit pair guard and balance counts all messages. Add the stated scope and evidence contract after approval. |
| R093 | 짝꿍 출석 확인서 | 공동 활동일 20일 이상, 활동일 합집합 대비 중첩률 70% 이상 | Review | Twenty same dates may reflect an active group clock rather than interaction. Keep an attendance claim and report union/intersection and window length. |
| R094 | 첫 말풍선 보존증 | 시각이 유효한 메시지 1개 이상, 최초 관측일 기준 | Permissive | Any accepted upload receives it and engine uses first in-scope 2026 message. Treat as a keepsake and decide whether to use oldest observed metadata. |
| R095 | 대화자산 잔고증명서 | 누적 메시지 10000개 이상 | Review | Cumulative volume primarily rewards size and duration. Keep fixed milestone if intended and define how it stacks with R096. |
| R096 | 말풍선 4만 호 돌파 기념증 | 완전 또는 부분 관측 연도에서 실제 관측 40001개 이상 | Redundant | Strict upper tier of R095 on the same metric. Use progression and issue or display the highest attained tier. |
| R097 | 연말 대화 흑자 결산서 | 같은 연도 완전 관측 월 6개 이상, 마지막 3개월 평균이 최초 3개월 대비 20% 이상 증가 | Review | Same 20% gate as R065 but endpoint windows. Consider a minimum baseline and preserve distinct comparison periods. |
| R098 | 맞춤법 제n조 제m항 위반 고발서 | 검사 문장 50개 이상, 오류 문장 10개 이상 및 오류율 20% 이상 | Mismatch | Finite typo dictionary and copy claiming general spelling violations disagree. Require covered opportunities and clarify exactly what was checked. |
| R099 | 소리없는 아우성 고발장 | 5번과 동일 | Redundant | Exact R005/R117 evidence. Keep alternate wording without separate eligibility. |
| R100 | 무의미 웃음 남발 고발장 | 유효 질문 응답 20건 이상, 해당 단독 웃음 5건 이상 및 25% 이상 | Coverage | Distinguish genuine answer-required questions from joking prompts and define laughter-only normalization consistently with R120. |
| R101 | 도배범 고발서 | 기록 시각 차이 1분 이내 동일 발신자 정규화 동일 본문 3개 이상 연속 전송 묶음 5회 이상 (명시적 인용 제외) | Review | Exact repeat after normalization can include legitimate repeated shorthand. Check platform quoting, bursts and dedup across duplicate exports. |
| R102 | 불성실 근무 고발장 | 활동 중인 방에서 가입 기간 확인된 참여자의 연속 비활동 30일 이상, 방 활동일 10일 이상 | Mismatch | Engine uses days between participant messages and checks 10 active room days overall. Confirm membership and count room activity inside the actual absence window. |
| R103 | 상습 읽씹 의심 통지서 | 1:1, 답장 표본 20건 이상, 01–08시 겹치는 공백 제외, 6시간 이상 및 평소 답장 중앙값 5배 이상인 공백 5건 이상·25% 이상 | Coverage | Adjacent turn gaps are a proxy, and eligible short turns vs all observed turns are different sample gates. Document the denominator and sleep-boundary behavior. |
| R104 | 상습 선처 요청 남용 고발장 | 지연 답장 5건 이상, 같은 사유와 사과 3회 이상 | Mismatch | Exact normalized reply text prefilter misses paraphrased same reasons; counting a repeated boilerplate reason may also conflate events. Keep distinct episodes. |
| R105 | 대화 흐름 무단 절단 고발장 | 평가 세션 20개 이상, 미해결 질문을 남긴 종료 5건 이상 및 25% 이상 | Mismatch | A session ending leaves a question open, but later responses can answer it. Define whether this is session closure or a timed unanswered-question rule. |
| R106 | 선톡 무임승차 고발장 | 참여 세션 20개 이상, 선톡 지분 5% 이하 | Mismatch | Denominator is all room sessions, while eligibility concerns joined sessions. Consider starts within eligible attended sessions or explicitly retain room share. |
| R107 | 취침권 침해 고발장 | 명시적 취침 선언 후 10분 이내 비긴급 추가 질문 3회 이상, 서로 다른 세션 | Coverage | Explicit sleep intention versus “good night” farewell needs labeled examples; compare repeated questions in one episode with independent sessions. |
| R108 | 전력 부족 고발장 | 전력 부족 언급 5건 이상, 3일 이상 | Coverage | Battery keywords may mean charging normally or a different device. Confirm actual low battery and separate repeated notes on one event. |
| R109 | 다정함 과잉 공급 고발장 | 일상 세션 20개 이상, 다정 반응 세션 10개 이상 및 50% 이상 | Coverage | Validate sincere ordinary affection versus sarcasm, coercive insinuation and the distress cases covered by R053. |
| R110 | 단톡방 집단 의사결정 방해 고발장 | 조율 기회 10건 이상, 번복·명시 질문 미응답 3건 이상 | Permissive | Three cases with 10 opportunities can qualify irrespective of rate. Distinguish changed plans from a directed unanswered question and review rate. |
| R111 | 우정 유지비 미납 통지서 | 1:1 또는 귀속 가능한 쌍에서 선톡·만남 제안 각각 10건 이상, 동일 한쪽 지분 각각 80% 이상 | Mismatch | Criterion allows attributable group pairs but engine only supports dyads; clarify scope until turns and proposals can be attributed to group pairs. |
| R112 | 대화 유동성 공급 중단 통지서 | 마지막 연속 완전 관측 월 6개, 최근 3개월 평균이 이전 3개월 대비 50% 이상 감소 (이전 평균 100개 이상) | Review | A partial or missing export can imitate a decline. Retain full-month and baseline rule and validate export continuity assumptions. |
| R113 | 초성 통신 증후군 | 67번과 동일 | Redundant | Exact R067 duplicate. Store shared eligibility with alternate document framing. |
| R114 | 한 음절 회신 증후군 | 유효 답장 30건 이상, 지정 한 음절 단독 답장 30% 이상 | Mismatch | Only selected literal texts count and all observed short reply turns are the denominator. Clarify list, normalization and media behavior. |
| R115 | 상습 문장부호 증후군 | 68번과 동일 | Redundant | Exact R068 duplicate. Prefer one punctuation criterion with alternate presentation. |
| R116 | 상습 질문 증후군 | 4번과 동일 | Redundant | Exact R004 duplicate. Question marks do not prove a question; align claim with signal or require semantic question evidence. |
| R117 | 큰목소리 증후군 | 5번과 동일 | Redundant | Exact R005 and R099 duplicate. Retain variant without duplicate qualification. |
| R118 | 여운 남기기 중독 증후군 | 말줄임표 종료 메시지 10개 이상, 텍스트의 15% 이상 | Review | Overlaps punctuation style, while repeated ellipses are distinct behavior. Validate three-dot and Unicode ellipsis forms and time spread. |
| R119 | 감정의 소용돌이 증후군 | 6번과 동일 | Redundant | Exact R006 duplicate. Preserve only as an alternate document. |
| R120 | 상습 비웃음 증후군 | 유효 직접 답장 30건 이상, ㅋ 한 글자 단독 답장 10개 이상 및 20% 이상 | Mismatch | Uses observed 1:1 speaker transitions and exact single ㅋ; catalog claims direct replies. Consider shared semantic directness and explicit normalization. |
| R121 | 습관성 이모티콘 사용 증후군 | 13번과 동일 | Redundant | Exact R013 duplicate. Consolidate eligibility and clarify platform coverage. |
