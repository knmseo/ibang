/* 이방뭐야 다국어 (디자인 담당) — 한국어 · English · 日本語
   화면에 그려진 한국어를 번역 사전에서 찾아 바꿔 넣음(정확히 같은 글 + 숫자가 섞인 글은 패턴).
   그래서 각 페이지 스크립트를 고치지 않아도 됨. 한국어일 때는 아무것도 하지 않음.
   - 화면 문구: 아래 UI 사전 (디자인 번역)
   - 콘텐츠(기관명·항목 이름·설명 등): i18n-content.js의 IB_CONTENT (팀 번역, 비어 있으면 한국어 그대로)
   언어 선택: ?lang=en|ja|ko → 저장된 선택 → 브라우저 언어 순 */
(function () {
  var IB = window.IB = window.IB || {};
  var LANGS = ['ko', 'en', 'ja'];
  var q = /[?&]lang=(ko|en|ja)\b/.exec(location.search);
  var saved = null; try { saved = localStorage.getItem('ibang-lang'); } catch (e) {}
  var nav = (navigator.language || 'ko').toLowerCase();
  var lang = q ? q[1] : LANGS.indexOf(saved) >= 0 ? saved : nav.indexOf('ko') === 0 ? 'ko' : nav.indexOf('ja') === 0 ? 'ja' : 'en';
  if (q) { try { localStorage.setItem('ibang-lang', lang); } catch (e) {} }
  IB.lang = lang;
  document.documentElement.lang = lang;

  /* ---------- 화면 문구: 한국어 → [English, 日本語] ---------- */
  var UI = {
    // 공통 · 메인
    '이방뭐야': ['Ibangmwoya', 'イバンムォヤ'],
    '이방뭐야 홈': ['Ibangmwoya home', 'イバンムォヤ ホーム'],
    '올해 우리 대화': ['Chatrooms 2026 wrapped', '今年のわたしたちのトーク'],
    '통계': ['Stats', '統計'],
    '정체가 뭐야?': ['What are we?', 'このトーク、何者？'],
    '한번에 몰아보는': ['Your group chat\'s', '一気に振り返る'],
    '채팅방 연말결산': ['year, wrapped', 'トークルームの年末まとめ'],
    '이방뭐야 · 한번에 몰아보는 채팅방 연말결산': ['Ibangmwoya · Your group chat\'s year, wrapped', 'イバンムォヤ · トークルームの1年を一気に振り返る'],
    '인증서 발급받기': ['Get certified', '証明書をもらう'],
    '내 대화로 발급받기': ['Certify my chat', '自分のトークで作る'],
    '우리 대화로 발급받기': ['Certify our chat', 'みんなのトークで作る'],
    '내 인증서 받기': ['Get mine', '自分の証明書をもらう'],
    '올리고, 넘기고, 받기': ['Upload, swipe, collect', 'アップして、めくって、もらう'],
    '대화 내보내기 파일 올리기': ['Upload your chat export', 'トークの書き出しファイルをアップ'],
    '통계 카드 넘겨 보기': ['Swipe through the stats', '統計カードをめくる'],
    '사람별 인증서 받기': ['Get a certificate for everyone', 'メンバーごとに証明書をもらう'],
    '카카오톡': ['KakaoTalk', 'カカオトーク'], '인스타그램 DM': ['Instagram DM', 'Instagram DM'], '인스타 DM': ['Instagram DM', 'インスタDM'],
    '인스타그램': ['Instagram', 'Instagram'], '왓츠앱': ['WhatsApp', 'WhatsApp'], '라인': ['LINE', 'LINE'],
    '닫기': ['Close', '閉じる'], '취소': ['Cancel', 'キャンセル'],
    '버전': ['Version', 'バージョン'],
    '최신 버전 확인': ['Check for updates', 'アップデートを確認'],
    '최신 버전입니다.': ['You’re up to date.', '最新バージョンです。'],
    '버전을 확인할 수 없어요.': ['Could not check for updates.', 'バージョンを確認できませんでした。'],
    '새 버전 {version}': ['New version {version}', '新しいバージョン {version}'],
    '새 버전 열기': ['Open new version', '新しいバージョンを開く'],
    // 업로드
    '내 대화 올리기': ['Upload my chat', 'トークをアップ'],
    '대화 분석은 이 폰 안에서만 합니다': ['Your chat is analysed only on this phone', 'トークの分析は、このスマホの中だけで行います'],
    '외부 AI를 쓰지 않습니다.': ['No outside AI.', '外部のAIは使いません。'],
    'ChatGPT 같은 서비스에 대화를 보내지 않습니다.': ['Your chat is never sent to ChatGPT or any similar service.', 'ChatGPTなどのサービスにトークを送ることはありません。'],
    '엔진은 직접 만들었습니다.': ['We built the engine ourselves.', '分析エンジンは自分たちで作りました。'],
    '저희도 볼 수 없습니다.': ['Even we can\'t see it.', '私たちにも見えません。'],
    '대화 원문은 어떤 서버에도 저장되지 않습니다.': ['Your chat is never stored on any server.', 'トークの中身は、どのサーバーにも保存されません。'],
    '대화 내용은 기기 밖으로 나가지 않습니다': ['Your chat never leaves this device', 'トークの中身は端末の外に出ません'],
    '분석은 처음부터 끝까지 폰 안에서 끝납니다.': ['Every step of the analysis happens on your phone.', '分析は最初から最後まで、スマホの中だけで完結します。'],
    '자체 개발한 인공신경망이 폰 안에서 15초 안에 판단합니다.': ['Our own neural network decides on your phone, in under 15 seconds.', '自作のニューラルネットワークが、スマホの中で15秒以内に判定します。'],
    '자동': ['Auto', '自動'], 
    '대화 파일 내보내는 방법': ['How to export your chat', 'トークの書き出し方'], '내보낼 때 공유 목록에서 바로 보내기': ['Send straight from the share menu when you export', '書き出すときに、共有メニューから直接送れます'],
    '사진 저장 · 파일 올리기가 막힐 수 있어요. 브라우저에서 열어 주세요.': ['Saving images and uploading files may not work here. Please open this in your browser.', 'ここでは画像の保存やファイルのアップができないことがあります。ブラウザで開いてください。'],
    '화면의 공유 · 더보기(⋯) → ‘Safari로 열기’': ['Tap Share or More (⋯) → "Open in Safari"', '共有 · その他（⋯）→「Safariで開く」'],
    '오른쪽 위 더보기(⋮) → ‘다른 브라우저로 열기’': ['Tap More (⋮) at the top right → "Open in another browser"', '右上のその他（⋮）→「他のブラウザで開く」'],
    '브라우저 안내': ['Browser notice', 'ブラウザのご案内'],
    '세부 수치 보기 →': ['See the detailed stats →', '詳しい数字を見る →'],
    '{app} 안에서 열려 있어요': ['This is open inside {app}', '{app}のアプリ内で開いています'], '브라우저에서 열기': ['Open in browser', 'ブラウザで開く'],
    '브라우저로 옮겨 두면, 대화를 내보낸 뒤 돌아와서 바로 파일을 고를 수 있어요.': ['Move to your browser so you can export the chat, come back and pick the file right away.', 'ブラウザに移しておけば、トークを書き出したあと戻ってきて、すぐにファイルを選べます。'],
    '안 열리면 화면 아래나 위의 공유 · 더보기(⋯) 버튼 → ‘Safari로 열기’ 또는 ‘외부 브라우저에서 열기’': ['If nothing happens: tap the share or more (⋯) button at the top or bottom → “Open in Safari” or “Open in external browser”', '開かないときは、画面の上か下にある共有 · その他（⋯）→「Safariで開く」または「外部ブラウザで開く」'],
    '안 열리면 화면 오른쪽 위 더보기(⋮) → ‘다른 브라우저로 열기’': ['If nothing happens: tap more (⋮) at the top right → “Open in other browser”', '開かないときは、画面右上のその他（⋮）→「他のブラウザで開く」'],
    '화면 아래나 위의 공유 · 더보기(⋯) 버튼 → ‘Safari로 열기’ 또는 ‘외부 브라우저에서 열기’를 눌러 주세요.': ['Tap the share or more (⋯) button at the top or bottom → “Open in Safari” or “Open in external browser”.', '画面の上か下にある共有 · その他（⋯）→「Safariで開く」または「外部ブラウザで開く」をタップしてください。'],
    '화면 오른쪽 위 더보기(⋮) → ‘다른 브라우저로 열기’를 눌러 주세요.': ['Tap more (⋮) at the top right → “Open in other browser”.', '画面右上のその他（⋮）→「他のブラウザで開く」をタップしてください。'],
    '페이스북': ['Facebook', 'Facebook'], '네이버 앱': ['the Naver app', 'NAVERアプリ'],
    '읽을 수 없는 파일 형식이에요. 앱에서 내보낸 대화 파일(.txt · .csv · .json · .html · .zip)을 올려 주세요.': ["That file type can't be read. Upload the chat file your app exported (.txt · .csv · .json · .html · .zip).", 'このファイル形式は読めません。アプリから書き出したトークファイル(.txt · .csv · .json · .html · .zip)を選んでください。'],
    '기기': ['Device', '端末'], '안드로이드': ['Android', 'Android'],
    '폴더째 고르기': ['Choose a whole folder', 'フォルダごと選ぶ'],
    '본인 발언': ['In their own words', '本人の発言'], '외 {n}번 더': ['and {n} more', 'ほか{n}回'], '외 {n}일 더': ['and {n} more days', 'ほか{n}日'],
    '알면 좋은 상식': ['Good to know', 'ちょっと豆知識'],
    '여기에 끌어 놓거나 눌러서 고르기': ['Drop it here or tap to choose', 'ここにドロップするか、タップして選ぶ'],
    
    '분석 시작 →': ['Start analysis →', '分析スタート →'], '심사 준비 중': ['Getting ready', '準備中'],
    '파일 없이 먼저 보기': ['Try without a file', 'ファイルなしで試してみる'],
    '단톡방 샘플': ['Group chat sample', 'グループのサンプル'], '1:1 샘플': ['1:1 sample', '1対1のサンプル'],
    '6명 · 야식 원정대': ['6 people · Late-night snack crew', '6人 · 夜食遠征隊'], '2명 · 둘만의 방': ['2 people · just the two of you', '2人 · ふたりだけのトーク'],
    '이 탭에 남은 대화와 분석 결과 지우기': ['Clear chats and results in this tab', 'このタブに残っているトークと分析結果を消す'],
    '어느 대화방이에요?': ['Which chat room?', 'どのトークルーム？'],
    '사용법': ['How to use', '使い方'],
    // 흐름 단계 막대 · 쪽 (12-24)
    '방 이름': ['Room name', 'ルーム名'],
    '시상식': ['Awards', '授賞式'],
    '카드를 클릭해보세요': ['Tap a card to open it', 'カードをタップしてみて'],
    '올리고, 보고, 나누기': ['Upload, look, share', 'アップして、見て、シェア'],
    '방 이름 · 칭호 · 시상식 보기': ['See the room name, titles and awards', 'ルーム名 · 称号 · 授賞式を見る'],
    '통계 넘겨 보고 공유하기': ['Swipe through the stats and share', '統計をめくってシェア'],
    '분석 중': ['Analysing', '分析中'], '분석 오류 · 다시 시도해 주세요': ['Analysis failed · please try again', '分析エラー · もう一度試してください'],
    '최근 올린 대화': ['Recent chats', '最近アップしたトーク'], '오늘': ['Today', '今日'], '어제': ['Yesterday', '昨日'],
    '우리 대화도 분석하기': ['Analyse our chat too', 'わたしたちのトークも分析する'],
    '칭호 카드': ['Title card', '称号カード'],
    '분석 준비 중': ['Getting ready', '準備中'],
    '칭호 모음': ['Titles', '称号まとめ'],
    '칭호 · {n}장': ['Titles · {n}', '称号 · {n}枚'],
    '숫자 세기': ['Counting', '数えています'],
    '방 이름 짓기': ['Naming the room', 'ルーム名をつけています'],
    '칭호 · 시상식 고르기': ['Picking titles and awards', '称号と授賞を選んでいます'],
    '통계 준비': ['Preparing stats', '統計を準備しています'],
    '분석 중…': ['Analysing…', '分析中…'],
    '칭호를 준비하고 있어요.': ['Getting the titles ready.', '称号を準備しています。'],
    '칭호를 볼 사람을 골라 주세요.': ['Choose whose title to see', '称号を見る人を選んでね。'],
    '그 밖의 칭호': ['Other titles', 'その他の称号'],
    '칭호를 불러올 수 없어요': ['Couldn\'t load the titles', '称号を読み込めませんでした'],
    '링크가 올바르지 않아요.': ['This link is broken.', 'リンクが正しくありません。'],
    '이방뭐야에서 내 대화 분석하기 →': ['Analyse your chat on Ibangmwoya →', 'イバンムォヤで自分のトークを分析する →'],
    '아직 분석이 끝나지 않았어요.': ['The analysis isn\'t finished yet.', 'まだ分析が終わっていません。'],
    '통계에서 분석 다시 시작': ['Restart from the stats', '統計から分析をやり直す'],
    '판단 기준': ['Criterion', '判定の基準'],
    '기본 기준': ['Default', '基本の基準'],
    '기준선': ['Bar', '基準ライン'],
    '잘못 읽힌 대화나 이상한 칭호 · 통계 제보': ['Report a misread chat or odd title or stat', '読み間違いや変な称号 · 統計を報告する'],
    '칭호 · 이방뭐야': ['Titles · Ibangmwoya', '称号 · イバンムォヤ'],
    '칭호 카드 · 이방뭐야': ['Title card · Ibangmwoya', '称号カード · イバンムォヤ'],
    '칭호를 눌러보세요': ['Tap a title to open it', '称号をタップしてみて'],
    '통계자료 보기': ['See the stats', '統計を見る'],
    '세부 수치': ['The details', '詳しい数字'],
    '우리 방 전체': ['Our room', 'ルーム全体'],
    // 메인 히어로 (시안 3)
    '숫자로 보는': ['Your year in chat,', '数字で見る'],
    '올해 우리의 대화': ['by the numbers', '今年のわたしたちのトーク'],
    '대화는 이 브라우저 안에서만 분석합니다': ['Your chat is analysed only in this browser', 'トークは、このブラウザの中だけで分析します'],
    '내 대화 분석하기': ['Analyse my chat', '自分のトークを分析する'],
    '예시로 먼저 보기': ['See an example', 'まずはサンプルを見る'],
    '대화 내보내는 방법': ['How to export a chat', 'トークの書き出し方'],
    '가이드': ['Guides', 'ガイド'],
    '본문 바로가기': ['Skip to content', '本文へスキップ'], '이용약관': ['Terms', '利用規約'], '개인정보처리방침': ['Privacy', 'プライバシーポリシー'],
    '쿠키': ['Cookies', 'Cookie'], '문의': ['Contact', 'お問い合わせ'], '개발진': ['Team', '開発チーム'], '더 보기': ['More', 'もっと見る'], '이방뭐야 소개': ['About Ibangmwoya', 'イバンムォヤについて'], '약관과 정책': ['Terms and policies', '規約とポリシー'],
    '이 문서는 한국어로 제공됩니다.': ['This document is available in Korean only.', 'この文書は韓国語のみでのご案内です。'],
    '이름으로 찾기': ['Search by name', '名前で探す'], '검색 결과 없음': ['No matches', '見つかりませんでした'],
    '올해 대화 없음': ['None this year', '今年のトークなし'], '올해 한 사람만 말함': ['One-sided', '今年は1人だけが発言'],
    '메시지 없음': ['No messages', 'メッセージなし'], '파일을 읽을 수 없음': ["Can't read file", '読み込めません'],
    '분석 실패': ['Failed', '分析できませんでした'], '미리보기 생략': ['Not previewed', 'プレビューなし'], '이름 없는 대화': ['Untitled chat', '名前のないトーク'],
    '이방뭐야 앱 설치': ['Install Ibangmwoya', 'イバンムォヤをインストール'],
    '신경망이 대화를 읽는 중': ['The neural network is reading your chat', 'ニューラルネットワークがトークを読んでいます'],
    '통계 분석': ['Stats', '統計の分析'],
    '계산': ['Calculating', '計算'],
    '신경망': ['Neural net', 'ニューラルネットワーク'],
    '대화의 통계를 세는 중': ['Counting your chat', 'トークの統計を数えています'],
    '대화를 기기 안에서 정리하고 있어요': ['Sorting your chat on this device', 'この端末の中でトークを整理しています'],
    '기록을 계산하는 중': ['Working out the records', '記録を計算しています'],
    '센 숫자로 비율 · 순위 · 기록을 맞춰 보고 있어요': ['Turning the counts into shares, ranks and records', '数えた数字から、割合 · 順位 · 記録を出しています'],
    '말이 되는지 · 웃긴지 하나씩 보고 있어요': ['Checking each line: does it make sense, is it funny', '意味が通るか、笑えるかを1つずつ見ています'],
    '그만두기': ['Stop', 'やめる'],
    '대화를 기기 안에서 정리하고 있어요': ['Sorting the chat on this device', 'この端末の中でトークを整理しています'],
    '말이 되나': ['Makes sense?', '意味は通る？'],
    '웃긴가': ['Funny?', '笑える？'],
    '공유 목록에서 바로 보내기': ['Send straight from the share menu', '共有メニューから直接送れます'],
    
    
    
    
    '파일 창 아래 ‘최근 항목’을 누르면 맨 위에 있어요': ['Tap “Recents” at the bottom of the file picker — it’s at the top', 'ファイル画面の下の「最近使った項目」をタップすると、いちばん上にあります'],
    '방금 저장한 대화는 최근 맨 위에 있어요': ['The chat you just saved is at the top of Recent', 'さっき保存したトークは「最近」のいちばん上にあります'],
    
    
    
    
    
    
    '공유 목록에서 이방뭐야': ['Pick Ibangmwoya in the share menu', '共有メニューでイバンムォヤを選ぶ'],
    
    
    
    
    
    '공유 파일을 열 수 없습니다. 파일을 다시 공유하거나 직접 선택해 주세요.': ['Could not open the shared files. Share them again or select them here.', '共有されたファイルを開けませんでした。もう一度共有するか、ここで直接選んでください。'],
    'Instagram ZIP 안에 대화방 메시지 파일이 없습니다.': ['The Instagram ZIP contains no conversation files.', 'InstagramのZIPに、トークのメッセージファイルが入っていません。'],
    '왓츠앱 ZIP은 256MB까지 읽을 수 있어요.': ['WhatsApp ZIP files can be up to 256 MB.', 'WhatsAppのZIPは256MBまで読み込めます。'],
    '텍스트 파일은 각각 64MB까지 읽을 수 있어요.': ['Each text file can be up to 64 MB.', 'テキストファイルは1つにつき64MBまで読み込めます。'],
    'ZIP 항목이 너무 많습니다. 압축을 풀고 대화 파일을 직접 선택해 주세요.': ['The ZIP contains too many entries. Unzip it and select the conversation files directly.', 'ZIPの中身が多すぎます。解凍してから、トークのファイルを直接選んでください。'],
    '분할 ZIP은 지원하지 않습니다. 압축을 풀고 대화 파일을 직접 선택해 주세요.': ['Unzip this split archive and select the conversation files directly.', '分割ZIPには対応していません。解凍してから、トークのファイルを直接選んでください。'],
    '왓츠앱 ZIP64 압축을 풀고 _chat.txt를 직접 선택해 주세요.': ['Unzip the WhatsApp ZIP64 archive and select _chat.txt directly.', 'WhatsAppのZIP64は、解凍してから _chat.txt を直接選んでください。'],
    '암호화된 ZIP 대화 파일은 지원하지 않습니다.': ['Unzip the encrypted conversation file before selecting it.', 'パスワード付きZIPのトークファイルには対応していません。'],
    
    
    
    
    
    
    '대화 정리 중…': ['Organizing chat…', 'トークを整理しています…'], '파일을 선택해 주세요.': ['Please choose a file.', 'ファイルを選んでください。'],
    '파일 분석 중 오류가 발생했습니다.': ['Something went wrong while reading the file.', 'ファイルの分析中にエラーが起きました。'],
    '이 브라우저에서는 파일 분석을 시작할 수 없습니다.': ["This browser can't analyze files.", 'このブラウザでは分析を始められません。'],
    
    '이 탭의 대화 및 분석 결과를 삭제했어요.': ['Cleared chats and results in this tab.', 'このタブのトークと分析結果を消しました。'],
    '설치했어요': ['Installed', 'インストールしました'],
    // 통계
    '다음 →': ['Next →', '次へ →'], '우리 방 칭호': ['Our titles', 'わたしたちの称号'], '2026년 우리 방의 이름은': ["This year, our chat is called", '2026年、私たちのトークの名前は'], '우리 방 통계 보기 →': ['See our chat stats →', 'トークの統計を見る →'],
    '통계적으로 뽑은 2026 최고의 순간': ['2026 best moments, picked by the numbers', '統計で選んだ2026年のベストシーン'],
    '모두 열기': ['Open all', 'ぜんぶ開く'], '눌러서 열기': ['Tap to open', 'タップして開く'], '2026 칭호': ['2026 title', '2026年の称号'], '한 사람씩 눌러서 칭호를 열어 보세요 (메시지 많은 순)': ['Tap each person to reveal their title (most messages first)', '1人ずつタップして称号を開いてね（メッセージが多い順）'],
    '나는 누구?': ['Who am I?', 'わたしは誰？'], '팩 전체 링크 공유': ['Share the whole pack', 'パックまるごとリンクでシェア'], '대화가 길수록 더 좋은 순간이 나와요': ['Longer chats give better moments', 'トークが長いほど、いい場面が見つかります'],
    '이 방의 실제 대화에서 찾은 장면이에요': ['Real scenes found in this chat', 'このトークの実際の会話から見つけた場面です'], '다음 · 시상식 →': ['Next · Awards →', '次へ · 授賞式 →'],
    '모든 사람의 칭호가 링크 하나에 담겨요': ['Everyone\'s titles in one link', 'みんなの称号を、リンクひとつにまとめて送れます'],
    '이 링크를 받은 사람은 우리 방 통계와 모든 사람의 칭호를 볼 수 있어요. 한 장만 보내려면 칭호를 눌러 크게 본 뒤 ‘링크 공유’': ['Anyone with this link sees the room stats and everyone\'s titles. To send just one, open a title and use ‘Share link’', 'このリンクを受け取った人は、ルームの統計と全員の称号を見られます。1枚だけ送るなら、称号を開いて「リンクをシェア」'],
    '친구가 보낸 방': ['Sent by a friend', '友だちから届いたルーム'],
    '나도 해보기': ['Try mine', '自分もやってみる'],
    '친구가 보낸 방이에요 · ': ['A friend sent you this room · ', '友だちから届いたルームです · '],
    '내 대화로도 만들기': ['Make one from my chat', '自分のトークでも作る'],
    '이전': ['Back', '前へ'],
    '이전 카드': ['Previous card', '前のカード'],
    '팩 링크 공유': ['Share pack link', 'パックのリンクをシェア'], '인증서 팩': ['Certificate pack', '証明書パック'], '우리 방 인증서': ['Our chat certificates', 'わたしたちのトークの証明書'],
    '참여자 선택': ['Choose a person', 'メンバーを選ぶ'], '사진 저장': ['Save image', '画像を保存'], '링크 공유': ['Share link', 'リンクをシェア'], '저장 중…': ['Saving…', '保存中…'],
    '상세보기': ['Details', '詳しく見る'], '눌러서 열기': ['Tap to open', 'タップして開く'], '건너뛰기': ['Skip', 'スキップ'], '다시 열기': ['Replay', 'もう一度開く'], '다음 카드': ['Next card', '次のカード'], '팩 열기': ['Open pack', 'パックを開ける'], '인증서 팩': ['Certificate pack', '証明書パック'], '접기': ['Collapse', '閉じる'], '집계 기준': ['How it’s counted', '集計の基準'],
    '다음 카드': ['Next card', '次のカード'],
    '대화 정리': ['Organizing chat', 'トークを整理'], '기록 측정': ['Measuring records', '記録を測定'], '발급 후보 준비': ['Preparing eligible certificates', '発行候補を準備'],
    '심사 중…': ['Reviewing…', '審査中…'], '사진을 저장했어요': ['Image saved', '画像を保存しました'], '링크를 복사했어요': ['Link copied', 'リンクをコピーしました'], '링크를 만들 수 없어요': ["Couldn't make a link", 'リンクを作れませんでした'], '지금은 링크를 만들 수 없어요. 잠시 뒤 다시 눌러 주세요.': ["Can't make a link right now. Please tap again in a moment.", '今はリンクを作れません。少ししてからもう一度押してください。'],
    '링크가 잘렸거나 잘못됐어요': ['This link is cut off or broken', 'リンクが途中で切れているか、間違っています'], '보낸 사람에게 링크를 다시 받아 주세요.': ['Ask the sender to share the link again.', '送ってくれた人に、もう一度リンクをもらってください。'], '이방뭐야 구경하기': ['Take a look at Ibangmwoya', 'イバンムォヤをのぞいてみる'], '링크를 열 수 없어요': ["Can't open this link", 'リンクを開けません'],
    '이 브라우저에서는 사진 저장이 안 돼요. 화면을 캡처해 주세요.': ["This browser can't save images. Please take a screenshot.", 'このブラウザでは画像を保存できません。スクリーンショットを撮ってください。'],
    // 인증서 페이지
    '인증서 발급 완료': ['Certificates issued', '証明書の発行が完了しました'], '발급받을 사람을 선택해 주세요.': ['Choose a recipient', '受け取る人を選んでください。'],
    '인증서': ['Certificates', '証明書'], '진단서': ['Diagnoses', '診断書'], '표창장': ['Awards', '表彰状'], '칭호': ['Titles', '称号'], '고발서': ['Complaints', '告発状'], '질병': ['Diagnoses', '診断'],
    '기타 발급 문서': ['Other documents', 'その他の発行書類'],
    '대화 참여 인증서': ['Chat Participation Certificate', 'トーク参加証明書'], '이 방의 대화에 참여한 기록을 인증합니다.': ['Certifies participation in this chat.', 'このトークに参加した記録を証明します。'],
    '메시지': ['Messages', 'メッセージ'], '방 지문': ['Room fingerprint', 'ルームの指紋'], '인증서를 불러올 수 없어요': ["Couldn't load certificates", '証明書を読み込めません'], '대화 다시 올리기': ['Upload the chat again', 'トークをもう一度アップ'],
    '인증서 링크가 올바르지 않아요.': ['This certificate link is broken.', '証明書のリンクが正しくありません。'], '이방뭐야에서 내 인증서 받기 →': ['Get yours on Ibangmwoya →', 'イバンムォヤで自分の証明書をもらう →'],
    // 티켓
    '칭 호 수 여 증': ['TITLE', '称 号 授 与 証'], '표 창 장': ['AWARD', '表 彰 状'], '인 증 서': ['CERTIFICATE', '証 明 書'], '고 발 장': ['COMPLAINT', '告 発 状'], '진 단 서': ['DIAGNOSIS', '診 断 書'],
    '부여 칭호': ['Title granted', '授与する称号'], '위 사람은 아래 공적으로 표창함': ['Awarded for the following', '右の者は下記の功績により、これを表彰します'], '인증 항목': ['Certified for', '証明する項目'], '고발 내용': ['Charge', '告発の内容'], '진단명': ['Diagnosis', '診断名'],
    '적용 조항': ['Article', '適用条項'], '분류 코드': ['Code', '分類コード'],
    '※ 오락용 가상 문서이며 실제 법적 효력이나 판정이 없습니다.': ['※ A fictional document for fun. No legal effect.', '※ お遊び用の架空の書類です。法的な効力や判定はありません。'],
    '※ 오락용 가상 진단이며 실제 의학적 판정이 아닙니다.': ['※ A fictional diagnosis for fun. Not medical advice.', '※ お遊び用の架空の診断です。医学的な判定ではありません。'],
    '이방뭐야 발급': ['Issued by Ibangmwoya', 'イバンムォヤ発行'], '기준 대비': ['vs. the bar', '基準と比べて'], '방 안에서의 위치': ['Rank in the room', 'ルームの中での位置'], '판정 강도': ['Strength', '判定の強さ'],
    '압도도': ['Lead', '圧倒度'], '희귀도': ['Rarity', 'レア度'], '재미': ['Fun', 'おもしろさ'], '아슬아슬': ['Barely', 'ギリギリ'], '압도적': ['Dominant', '圧倒的'],
    '연속 기록': ['Streaks', '連続記録'], '많을수록 유리': ['Higher is better', '多いほど有利'], '짧을수록 유리': ['Lower is better', '短いほど有利'],
    '발급 기준': ['Bar', '発行の基準'], '끊긴 기간': ['Break', '途切れた期間'],
    '수여 사유': ['Why you earned it', '授与の理由'], '통계자료': ['Supporting statistics', '統計データ'], '판단기준': ['Award criteria', '判定の基準'],
    '내보내기 기록': ['Export record', '書き出しの記録'],
    '실제 대화 인용': ['Quoted messages', '実際の会話から引用'], '실제 대화': ['From the chat', '実際の会話'], '기록실': ['Record room', '記録室'], '대화 기록': ['Chat record', '会話の記録'],
    '대화 날짜': ['Conversation date', '会話の日付'],
    '사진 첨부': ['Photo attachment', '写真の添付'], '미디어 첨부': ['Media attachment', 'メディアの添付'],
    '기준': ['Minimum', '基準'], '대화 참여 기록': ['Participation record', '会話への参加記録'],
    '초성 단독 응답': ['Initial-only replies', '子音だけの返信'],
    '사용일': ['Days used', '使った日数'], '활동일': ['Active days', '活動した日数'], '밈 사용 비중': ['Meme usage split', 'ミームの使用内訳'],
    '같은 표현이 나온 횟수': ['Uses of the expression', '同じ言い回しが出た回数'], '사용한 사람': ['People who used it', '使った人数'],
    '본인 사용': ['Recipient’s uses', '本人が使った回数'], '다른 참여자 사용': ['Other participants’ uses', 'ほかのメンバーが使った回数'],
    '첫 사용일': ['First use', '初めて使った日'], '마지막 사용일': ['Last use', '最後に使った日'],
    '확인된 사진': ['Verified photos', '確認できた写真'],
    '예고 날짜': ['Prediction date', '予告した日'], '관측 날짜': ['Scene date', 'その場面の日付'],
    '예고부터 후속 관측까지': ['From prediction to follow-up', '予告から次の言及まで'], '대화량 예고': ['Predicted chat activity', '会話量を予告'],
    '같은 사람이 다시 언급': ['Same person followed up', '同じ人がまた言及'], '후속 언급까지': ['Time to follow-up', '次の言及まで'],
    '그 사이 메시지': ['Messages in between', 'その間のメッセージ'], '방문 기록': ['Visit record', '出入りの記録'],
    '입장': ['Joined', '入室'], '퇴장': ['Left', '退室'], '기록상 체류': ['Recorded stay', '記録上の滞在時間'],
    '화제가 꺾인 순간': ['When the topic took a turn', '話題が変わった瞬間'], '취침·기상 보고': ['Reported sleep and wake times', '寝る · 起きた報告'],
    '다른 참여자가 기술 용어로 반응': ['Another person replied with a technical term', 'ほかのメンバーが専門用語で反応'],
    '반응까지': ['Messages to the response', '反応までのメッセージ'], '경과 시간': ['Elapsed time', '経過時間'],
    '대화가 이어진 순서': ['How the exchange unfolded', '会話の流れ'], '게임 제안': ['Game proposed', 'ゲームを提案'],
    '다른 안건': ['New topic', '別の話題'], '시작 재확인': ['Checked the start again', '開始をもう一度確認'], '재확인까지': ['Time to check again', '再確認までの時間'],
    '퀴즈 제안': ['Quiz posed', 'クイズを出題'], '다른 참여자의 추측': ['Another person guessed', 'ほかのメンバーの予想'],
    '출제자가 답 공개': ['The quiz setter revealed the answer', '出題者が答えを発表'], '답 공개까지': ['Time to the answer', '答えの発表まで'],
    '지나친 역부터 이동 경과까지': ['From missed stop to travel update', '乗り過ごしから移動報告まで'],
    '역을 지나쳤다고 알림': ['Reported missing a stop', '駅を乗り過ごしたと報告'], '같은 사람이 이동 경과 보고': ['Same person gave a travel update', '同じ人が移動の途中経過を報告'],
    '경과 보고까지': ['Messages to the update', '途中経過の報告までのメッセージ'],
    '참여 인원': ['Participants', '参加人数'],
    // 1:1 대결
    '1:1 대결': ['1:1 battle', '1対1の対決'], '8라운드 · 이긴 쪽 1점': ['8 rounds · 1 point each', '全8ラウンド · 勝ったほうに1点'], '최종 판정': ['Final verdict', '最終ジャッジ'],
    '경기 시작 →': ['Start →', '試合開始 →'], '다음 라운드 →': ['Next round →', '次のラウンド →'], '최종 판정 →': ['Final verdict →', '最終ジャッジ →'], '처음부터 다시 보기': ['Watch again', '最初から見る'], '결과 바로 보기': ['Skip to result', '結果をすぐ見る'],
    '무승부': ['DRAW', '引き分け'], '데이터 부족 · 건너뜀': ['Not enough data · skipped', 'データ不足 · スキップ'], '환상의 균형': ['Perfectly even', '奇跡のバランス'], '둘의 조합 유형': ['Your duo type', 'ふたりの組み合わせタイプ'],
    '장문 비율 · 60자 이상': ['Long messages · 60+ chars', '長文の割合 · 60文字以上'], '단답 비율 · 5자 이하': ['Short replies · ≤5 chars', '短文の割合 · 5文字以下'],
    // 이름이 들어가는 문장 (IB.t(키, 값)으로 씀)
    '{name}의 {title}': ["{name}'s {title}", '{name}の{title}'], '{issuer} 발급': ['Issued by {issuer}', '{issuer} 発行'], '인증서 팩 · {n}장': ['Certificate pack · {n}', '証明書パック · {n}枚'],
    '{room}에서': ['in {room}', '{room}にて'], '{name} 승': ['{name} wins', '{name}の勝ち'],
    'COMPLAINT · 가상': ['COMPLAINT · FICTIONAL', 'COMPLAINT · 架空'], 'DIAGNOSIS · 가상': ['DIAGNOSIS · FICTIONAL', 'DIAGNOSIS · 架空'], 'TITLE · 칭호': ['TITLE', 'TITLE · 称号'],
    '을 쌓으면': [' stacked', 'を積み上げると'], '10분 동안': ['In 10 min', '10分間で'],
    '같은 말 연속': ['Same line in a row', '同じ言葉の連投'], '3D 말투 공간': ['3D style space', '3D 話し方マップ'], '지금 닮은 정도 · 모든 짝': ['Similarity now · all pairs', 'いまの似ている度合い · 全ペア'], '짝별 변화': ['Change by pair', 'ペアごとの変化'], '시간대별': ['By hour', '時間帯ごと'], '요일별': ['By weekday', '曜日ごと'], '유행어마다 주별 사용': ['Weekly use per catchphrase', '流行語ごとの週ごとの使用回数'], '달마다 기분 점수': ['Mood score by month', '月ごとの気分スコア'], '그날 앞뒤 4주': ['Four weeks around that day', 'その日の前後4週間'], '달마다 글자 수': ['Characters by month', '月ごとの文字数'], '달마다 만남': ['Meetups by month', '月ごとに会った回数'], '메시지 수': ['Messages', 'メッセージ数'], '보통 단톡방 사용자와 비교': ['Compared with typical group chat users', '一般的なグループトークの利用者と比べて'], '여는 · 끝내는 대화': ['Opening · closing conversations', '会話を始める · 締める'], '그림으로 보기': ['As a picture', '図で見る'], '숫자로 보기': ['In numbers', '数字で見る'], '계산 방법': ['How it is calculated', '計算のしかた'], '끌어서 돌려 보기': ['Drag to rotate', 'ドラッグして回してみて'], '마지막 세 기간 평균': ['Average of the last three periods', '直近3期間の平均'], '진할수록 닮음': ['Darker = more alike', '濃いほど似ている'], '0 = 이 방의 평소 기분': ['0 = this room’s usual mood', '0 = このルームのいつもの気分'], '막대가 길수록 상위': ['Longer bar = higher rank', 'バーが長いほど上位'], '점 하나 = 한 사람의 한 시기. 세 축은 말투 차이를 가장 넓게 펼치는 방향이라 축마다 따로 뜻은 없어요': ['Each dot is one person in one period. The three axes spread style differences as widely as possible and have no meaning of their own.', '点1つ = 1人のある時期。3つの軸は話し方の違いがいちばん広がる向きなので、軸それぞれに意味はありません'], '답장까지 걸린 시간(중앙값) · 짧을수록 길게': ['Time to reply (median) · shorter = longer bar', '返信までにかかった時間（中央値） · 短いほどバーが長い'], '요일 × 시간': ['Weekday × hour', '曜日 × 時間'], '버스 1대': ['A bus', 'バス1台'], '수영장': ['Pool', 'プール'], '올림픽 수영장': ['Olympic pool', 'オリンピックプール'], '100m 달리기': ['100 m dash', '100m走'], '축구장': ['Soccer field', 'サッカー場'], '63빌딩': ['63 Building', '63ビル（ソウル）'], '에펠탑': ['Eiffel Tower', 'エッフェル塔'], '트랙 1바퀴': ['1 track lap', 'トラック1周'], '롯데월드타워': ['Lotte World Tower', 'ロッテワールドタワー（ソウル）'], '부르즈 할리파': ['Burj Khalifa', 'ブルジュ・ハリファ'], '마라톤': ['Marathon', 'マラソン'], 'ㅋ 한 글자 = 약 4.5mm': ['One ㅋ ≈ 4.5 mm', '笑い1つ = 約4.5mm'], '우리 방': ['Our room', 'わたしたちのルーム'], '공백 뺀 글자 수 · 책 분량은 추정': ['Characters without spaces · book lengths are estimates', '空白を除いた文字数 · 本の分量は推定です'], '예상 배터리 소모': ['Estimated battery used', '予想バッテリー消費'], '소리 내어 읽으면': ['Read aloud', '声に出して読むと'], '적게': ['Less', '少ない'], '많이': ['More', '多い'], '여는': ['Opens', '始める'], '끝내는': ['Ends', '締める'], '답장 받음': ['Answered', '返信あり'], '1칸 = 하루': ['1 tile = 1 day', '1マス = 1日'], '1월 1일': ['Jan 1', '1月1日'], '하위': ['Bottom', '下位'], '나머지': ['Rest', 'その他'],
    // 일본어 화면 보강 (Hans 12-24): 통계 카드 · 그림 · 상세보기
    '0시': ['0:00', '0時'],
    '6시': ['6:00', '6時'],
    '12시': ['12:00', '12時'],
    '18시': ['18:00', '18時'],
    '10분 넘으면 끝': ['Over 10 min ends it', '10分を超えたら終了'],
    '12달 달력': ['12-month calendar', '12か月カレンダー'],
    '1년 동안 날마다': ['Every day of the year', '1年間の毎日'],
    '1년 동안 보낸 메시지': ['Messages this year', '1年間に送ったメッセージ'],
    '1년 동안 쌓인 것': ['What piled up this year', '1年で積み上がったもの'],
    '1년 동안 쓴 글자': ['Characters typed this year', '1年間に書いた文字'],
    '1년 동안 정산한 돈': ['Money split this year', '1年間の割り勘'],
    '1년 동안 친 ㅋ': ['Laughs this year', '1年間の「笑」'],
    '1분마다 메시지': ['Messages per minute', '1分ごとのメッセージ'],
    '1월 대비': ['vs January', '1月と比べて'],
    '2026 우리 방': ['Our room 2026', '2026 わたしたちのトーク'],
    '1년 중 이 방이 있던 날': ['Days this room existed this year', '1年のうち、このトークがあった日'],
    '2026 이 방 시상식': ['2026 room awards', '2026 このトークの授賞式'],
    '개인 진단서': ['Personal diagnosis', '個人の診断書'],
    '광고': ['Ad', '広告'],
    '광고 닫기': ['Close ad', '広告を閉じる'],
    '누가 보냈나': ['Who sent them', '誰が送った？'],
    '누가 사진을 올렸나': ['Who posted photos', '誰が写真を上げた？'],
    '달마다 기분': ['Mood by month', '月ごとの気分'],
    '달마다 만난 횟수': ['Meetups by month', '月ごとの会った回数'],
    '달마다 사진': ['Photos by month', '月ごとの写真'],
    '대화 중 가장 긴 틈': ['Longest gap in the chat', '会話中のいちばん長い間'],
    '대화를 연 횟수 점유율': ['Share of conversations started', '会話を始めた回数のシェア'],
    '뒤로': ['Back', '戻る'],
    '사람마다 글자 수 비율': ['Share of characters per person', 'メンバーごとの文字数の割合'],
    '사람마다 기간별 말투 위치': ['Style position by period', 'メンバーごとの時期別の話し方'],
    '사람마다 영문자 비율': ['Share of English letters per person', 'メンバーごとの英字の割合'],
    '요일별 시간대 메시지': ['Messages by weekday and hour', '曜日 × 時間帯のメッセージ'],
    '진행 단계': ['Progress', '進行状況'],
    '책 분량과 우리 방 글자 수': ['Book lengths vs our characters', '本の分量とトークの文字数'],
    '최다 활동일 전후 4주 글자 수': ['Characters 4 weeks around the peak day', '最多活動日の前後4週間の文字数'],
    '추가 개인 문서': ['More personal documents', '追加の個人書類'],
    '통계 카드': ['Stats cards', '統計カード'],
    '페이지 하단 광고': ['Bottom-of-page ad', 'ページ下の広告'],
    '하루 평균': ['Daily average', '1日平均'],
    'A4 (약 1,000자)': ['A4 (≈1,000 chars)', 'A4（約1,000字）'],
    '원고지 (200자)': ['Manuscript sheet (200 chars)', '原稿用紙（200字）'],
    '카톡 한 화면 (약 300자)': ['One chat screen (≈300 chars)', 'トーク1画面（約300字）'],
    'PS5 프로': ['PS5 Pro', 'PS5 Pro'],
    '에어팟 프로 3': ['AirPods Pro 3', 'AirPods Pro 3'],
    '닌텐도 스위치 2': ['Nintendo Switch 2', 'Nintendo Switch 2'],
    '아이폰 18 프로': ['iPhone 18 Pro', 'iPhone 18 Pro'],
    '맥북 프로 14': ['MacBook Pro 14', 'MacBook Pro 14'],
    '제주 3박 4일 넷이서': ['Jeju, 4 days for four', '済州島3泊4日・4人'],
    '오키나와 2박 3일 넷이서': ['Okinawa, 3 days for four', '沖縄2泊3日・4人'],
    'LG 올레드 TV 65': ['LG OLED TV 65', 'LG 有機ELテレビ 65型'],
    '유럽 왕복 항공권 둘이서': ['Return flights to Europe for two', 'ヨーロッパ往復航空券・2人分'],
    '경차 한 대': ['A small car', '軽自動車1台'],
    '롤렉스 서브마리너': ['Rolex Submariner', 'ロレックス サブマリーナー'],
    '○ 처음 → ● 지금': ['○ start → ● now', '○ 最初 → ● 今'],
    '가까울수록 말투가 닮음': ['Closer = more alike', '近いほど話し方が似ている'],
    '가장 길게 끊긴 틈': ['Longest break', 'いちばん長く途切れた間'],
    '긴 침묵 순위': ['Longest silences', '長い沈黙ランキング'],
    '꾸준한 대주주': ['Steady majority holder', '安定の筆頭株主'],
    '꾸준한 대화 점화범': ['Steady conversation starter', '安定の会話の火付け役'],
    '높이 = 책 분량': ['Height = book length', '高さ = 本の分量'],
    '누가 ㅋ를 많이 쳤나': ['Who laughed most', '誰がいちばん笑った？'],
    '누가 제일 많이 말했나': ['Who talked the most', '誰がいちばんしゃべった？'],
    '눈금 = 물건 값(어림)': ['Ticks = rough prices', '目盛り = モノの値段（目安）'],
    '다른 단톡방 사람들과 비교하면': ['Compared with other group chatters', 'ほかのグループトークの人と比べると'],
    '다른 단톡방과 비교하면': ['Compared with other group chats', 'ほかのグループトークと比べると'],
    '다음 · 세부 수치 →': ['Next · details →', '次へ · 詳しい数字 →'],
    '단톡방 1년 글자 수 분포': ['Yearly characters across group chats', 'グループトークの年間文字数の分布'],
    '닫기 ✕': ['Close ✕', '閉じる ✕'],
    '달마다 ㅋ': ['Laughs by month', '月ごとの「笑」'],
    '달마다 우리 기분': ['Our mood by month', '月ごとの気分'],
    '달마다 정산': ['Splits by month', '月ごとの割り勘'],
    '답장 빠른 순서': ['Fastest repliers', '返信が早い順'],
    '답장까지 걸린 시간(평균) · 짧을수록 길게': ['Time to reply (mean) · shorter = longer bar', '返信までの時間（平均） · 短いほどバーが長い'],
    '대화를 먼저 거는 사람': ['Who starts conversations', '会話を始める人'],
    '덕질 이야기': ['Fandom talk', '推し活の話'],
    '말투가 닮은 두 사람': ['Most alike pair', '話し方が似ているふたり'],
    '매일 한 번 = 끝까지': ['Once a day = full bar', '毎日1回 = いっぱい'],
    '물 = 1년 정산액': ['Water = year\'s split total', '水位 = 1年の割り勘総額'],
    '받아 준 대화만 셉니다.': ['Only answered conversations count.', '返事があった会話だけを数えます。'],
    '버스': ['Bus', 'バス'],
    '사람마다 글자': ['Characters per person', 'メンバーごとの文字数'],
    '사람마다 단골 단어': ['Favourite word per person', 'メンバーごとの口ぐせ'],
    '사람마다 답장 시간 분포 (분)': ['Reply-time spread per person (min)', 'メンバーごとの返信時間の分布（分）'],
    '사람마다 메시지': ['Messages per person', 'メンバーごとのメッセージ'],
    '사람마다 사진': ['Photos per person', 'メンバーごとの写真'],
    '사람마다 영문자': ['English letters per person', 'メンバーごとの英字'],
    '쉬지 않고 제일 길게 떠든 날': ['Longest non-stop chat', '休まずいちばん長くしゃべった日'],
    '아무도 말 안 한 가장 긴 시간': ['Longest time nobody spoke', '誰も話さなかったいちばん長い時間'],
    '어떻게 대화하나': ['How we talk', 'どんなふうに話す？'],
    '얼마나 자주': ['How often', 'どのくらいの頻度？'],
    '영문자 비율': ['English-letter share', '英字の割合'],
    '영어 제일 많이 쓴 사람': ['Who used the most English', '英語をいちばん使った人'],
    '오늘도 떠드는 최애 수호단': ['Ever-chatty fandom guard', '今日もしゃべる推し守護隊'],
    '올린 사진': ['Photos posted', '上げた写真'],
    '올해 우리 방 통계를 친구들과 나눠 보세요': ['Share this year\'s stats with friends', '今年のトークの統計を友だちとシェアしよう'],
    '우리 방 칭호 보기 →': ['See our titles →', 'わたしたちの称号を見る →'],
    '우리 방, 언제부터?': ['Since when?', 'このトーク、いつから？'],
    '우리 방의 성장세': ['How our room grew', 'トークの成長ぶり'],
    '우리가 떠드는 요일 · 시간': ['When we chat', 'わたしたちがしゃべる曜日 · 時間'],
    '우리가 만난 횟수': ['Times we met', '会った回数'],
    '이모티콘': ['Sticker', 'スタンプ'],
    '입에 붙은 말': ['Catchphrase', '口ぐせ'],
    '자리를 지키는 부활 담당': ['The loyal reviver', 'いつもいる復活担当'],
    '늘 그 자리에 있는 마지막 인사 담당': ['Always there to say goodnight', 'いつもいる締めのあいさつ担当'],
    '늘 그 자리에 있는 심폐소생 담당': ['Always there to revive the chat', 'いつもいる心肺蘇生担当'],
    '자리를 지키는 막차 담당': ['The loyal last-train rider', 'いつもいる終電担当'],
    '적음 ░ ▓ 많음': ['Fewer ░ ▓ more', '少ない ░ ▓ 多い'],
    '정산 수영장': ['Split pool', '割り勘プール'],
    '제일 말 많은 사람': ['Biggest talker', 'いちばんしゃべった人'],
    '제일 시끄러웠던 날': ['Loudest day', 'いちばんにぎやかだった日'],
    '주도권 지수 · 100칸': ['Lead index · 100 tiles', '主導権指数 · 100マス'],
    '지금': ['Now', '今'],
    '진한 칸일수록 메시지가 많습니다.': ['Darker = more messages.', '濃いマスほどメッセージが多い'],
    '진할수록 많이 만난 달': ['Darker = more meetups', '濃いほどよく会った月'],
    '참여한 사람': ['Who joined', '参加した人'],
    '채팅이 폭주한 10분': ['The 10-minute frenzy', 'トークが暴走した10分'],
    '책 · 사진 · 돈': ['Books · photos · money', '本 · 写真 · お金'],
    '책마다 얼마나 왔나': ['Progress per book', '本ごとの進み具合'],
    '책으로 치면 몇 권?': ['How many books?', '本にすると何冊分？'],
    '책장': ['Bookshelf', '本棚'],
    '첫 대화': ['First chat', '最初の会話'],
    '최고': ['Best', '最高'],
    '칠한 만큼 = 우리 방 글자 수': ['Filled = our characters', '塗った分 = トークの文字数'],
    '칭호 다시 보기 →': ['See titles again →', '称号をもう一度見る →'],
    '칸 1개 = 1층': ['1 tile = 1 floor', '1マス = 1階'],
    '칸 하나 = 하루': ['1 tile = 1 day', '1マス = 1日'],
    '칸이 많을수록 대화를 열고 이끈 몫이 큼': ['More tiles = led more conversations', 'マスが多いほど会話を始めて引っぱった'],
    '핀 = 우리 방': ['Pin = our room', 'ピン = わたしたちのトーク'],
    '공유하기': ['Share', 'シェア'],
    '일': ['Sun', '日'],
    '월': ['Mon', '月'],
    '화': ['Tue', '火'],
    '수': ['Wed', '水'],
    '목': ['Thu', '木'],
    '금': ['Fri', '金'],
    '토': ['Sat', '土'],
    '재미로 보는 그래프입니다.': ['Just for fun.', 'お遊びのグラフです。'],
    '실제 단톡방 표본이 아니라 재미로 정한 분포입니다.': ['A made-up distribution, not real chat data.', '実際のトークのデータではなく、お遊びで決めた分布です。'],
    '실제 이용자 표본이 아닌 추정치입니다.': ['An estimate, not real user data.', '実際の利用者データではない推定値です。'],
    '추정치입니다.': ['Estimate.', '推定値です。'],
    '실제 길이를 잰 값은 아닙니다.': ['Not a measured length.', '実際に測った長さではありません。'],
    '메시지 수는 참고값입니다.': ['Message counts are for reference.', 'メッセージ数は参考値です。'],
    '시스템 메시지는 제외합니다.': ['System messages are excluded.', 'システムメッセージは除きます。'],
    '영어 단어 수는 아닙니다.': ['Not a word count.', '英単語の数ではありません。'],
    '아파트 층당 3m 기준입니다.': ['3 m per apartment floor.', 'マンション1階 = 3mで計算。'],
    '운동장 한 바퀴는 400m 기준입니다.': ['One lap = 400 m.', 'トラック1周 = 400mで計算。'],
    '공백을 뺀 글자 수입니다.': ['Characters without spaces.', '空白を除いた文字数です。'],
    '공백을 제외한 글자 수 순위입니다.': ['Ranked by characters without spaces.', '空白を除いた文字数の順位です。'],
    '빠른 순입니다.': ['Fastest first.', '早い順です。'],
    '계산합니다.': ['is calculated.', '計算します。'],
    '달마다 평균했습니다.': ['Averaged by month.', '月ごとに平均しました。'],
    '달별 합계는 함께 보여 줍니다.': ['Monthly totals are shown too.', '月ごとの合計も表示します。'],
    '일반 파일·동영상·종류 미확인 미디어는 제외합니다.': ['Files, videos and unknown media are excluded.', 'ファイル · 動画 · 種類不明のメディアは除きます。'],
    '내보내기 파일에서 사진 수를 확인할 수 있는 기록만 집계합니다.': ['Only photos the export confirms are counted.', '書き出しファイルで枚数が確認できた写真だけを数えます。'],
    '정산 단어와 금액이 함께 적힌 메시지를 합산합니다.': ['Adds messages with a split word and an amount.', '割り勘の言葉と金額が一緒に書かれたメッセージを合計します。'],
    '기준점은 버스(12m) · 수영장(50m) · 63빌딩(249m)입니다.': ['Markers: bus (12 m) · pool (50 m) · 63 Building (249 m).', '目安はバス（12m） · プール（50m） · 63ビル（249m）です。'],
    '말풍선 한 개를 한 줄(35px, 약 0.91cm)로 가정합니다.': ['One message = one line (35 px, ≈0.91 cm).', 'メッセージ1件を1行（35px、約0.91cm）とします。'],
    '공백을 제외한 글자를 한 줄로 이은 길이입니다(한 글자 10mm).': ['Characters without spaces laid in a line (10 mm each).', '空白を除いた文字を1列に並べた長さです（1文字10mm）。'],
    '모든 메시지의 ㅋ 글자를 세어 한 줄로 이은 길이로 바꿉니다.': ['All laughs laid end to end.', 'すべてのメッセージの「笑」を数えて、1列に並べた長さにします。'],
    '최초 확인 날짜부터 기준일까지의 달력 날짜 차이입니다.': ['Calendar days from the first record to today.', '最初の記録の日から基準日までの日数です。'],
    '방 개설일은 확인할 수 없으며 초대 안내는 첫 실제 메시지에서 제외합니다.': ['The room\'s creation date is unknown; invite notices don\'t count.', 'トークの作成日は分からないため、招待のお知らせは最初のメッセージに含めません。'],
    '시간순으로 인접한 두 메시지 사이의 최장 간격입니다.': ['The longest gap between two messages.', 'となり合う2つのメッセージのあいだの、いちばん長い間隔です。'],
    '메시지 간격이 10분 이하이면 한 대화로 잇습니다.': ['Messages within 10 min form one chat.', 'メッセージの間隔が10分以内なら、ひとつの会話とみなします。'],
    '10분 넘게 끊겨도 30분 안이고 맥락이 이어지면 같은 대화로 봅니다.': ['Breaks up to 30 min still count if the topic continues.', '10分以上途切れても、30分以内で話がつながっていれば同じ会話とみなします。'],
    '첫 메시지 시점부터 10분 미만의 이동 구간에서 메시지가 가장 많았던 기록입니다.': ['The 10-minute window with the most messages.', '10分未満の区間で、メッセージがいちばん多かった記録です。'],
    'URL을 제외한 A–Z 영문자의 개수를 합산합니다.': ['Counts A–Z letters, excluding links.', 'URLを除いたA–Zの英字の数を合計します。'],
    '표기 단위 출현 횟수입니다.': ['Number of appearances.', '出てきた回数です。'],
    '날짜는 최근 90일 속도(하루 80자)를 그대로 이어 간 예상': ['Dates assume the last-90-day pace continues', '日付は直近90日のペースが続いた場合の予想'],
    '속도는 최근 90일 하루 평균이고, 책 분량은 쪽수와 쪽당 글자 수로 어림한 추정치입니다.': ['Pace = last-90-day daily average; book lengths are estimates.', 'ペースは直近90日の1日平均、本の分量はページ数とページあたりの文字数から出した推定値です。'],
    '문고본 1권': ['1 paperback', '文庫本1冊'],
    '문고본 3권': ['3 paperbacks', '文庫本3冊'],
    '문고본 10권': ['10 paperbacks', '文庫本10冊'],
    '문고본 30권': ['30 paperbacks', '文庫本30冊'],
    '문고본 100권': ['100 paperbacks', '文庫本100冊'],
    '어린 왕자': ['The Little Prince', '星の王子さま'],
    '데미안': ['Demian', 'デミアン'],
    '해리 포터와 마법사의 돌': ['Harry Potter and the Philosopher\'s Stone', 'ハリー・ポッターと賢者の石'],
    '삼국지 10권': ['Romance of the Three Kingdoms (10 vols)', '三国志 全10巻'],
    '토지 20권': ['Toji (20 vols)', '土地 全20巻'],
    '라멘': ['Ramen', 'ラーメン'],
    '뿌링클 순살': ['Boneless chicken', '骨なしチキン'],
    '정산 추정액': ['Estimated split', '割り勘の推定額'],
    '집계한 정산 안내': ['Split messages counted', '数えた割り勘メッセージ'],
    '그 10분의 대화': ['Those 10 minutes', 'あの10分の会話'],
    '시험 · 마감 시즌': ['Exam & deadline season', 'テスト · 締め切りシーズン'],
    '문고본': ['Paperback', '文庫本'],
    '10개에 같은 낱말(2글자 이상, 누구나 쓰는 말 · 이름 · 웃음 빼고)이 2개 넘게 겹치거나, 다시 시작한 첫 말이 앞말을 받는 말(응 · 맞아 · 그거 · 아까 · 그래서 …)이면 이어진 것으로 판단합니다.': ['If 3+ words overlap or the restart answers what came before, it counts as one chat.', 'の10件で同じ言葉（2文字以上、よく使う言葉 · 名前 · 笑いを除く）が3つ以上重なるか、再開した最初の言葉が前の話を受けている（うん · それ · さっき …）なら、続いているとみなします。'],
    '2026년 실제 발신 메시지(텍스트, 사진 등 미디어, 이모티콘)를 포함하고': ['Includes all messages sent in 2026 (text, media, stickers)', '2026年に実際に送られたメッセージ（テキスト、写真などのメディア、スタンプ）を含み、'],
    '2시간 넘게 끊기면 새 대화로 보고, 3개 미만이거나 혼자 말한 대화는 뺍니다.': ['A 2-hour break starts a new chat; chats under 3 messages or solo ones are skipped.', '2時間以上途切れたら新しい会話とみなし、3件未満やひとりだけの会話は除きます。'],
    '60분 이상 이어지고 메시지가 20개 이상인 대화 중 가장 긴 것을 고릅니다. 배터리는 화면을 켜 둔 채 1시간에 15%p로 가정합니다.': ['Picks the longest chat of 60+ min and 20+ messages. Battery assumes 15 pts/hour with the screen on.', '60分以上続き、メッセージが20件以上の会話からいちばん長いものを選びます。バッテリーは画面をつけたまま1時間15%pで計算します。'],
    'URL · 참여자 이름 · 누구나 매일 쓰는 말(그래, 진짜, 오늘 …)을 뺀': ['Excluding links, names and everyday words', 'URL · メンバーの名前 · 誰でも毎日使う言葉（うん、ほんと、今日 …）を除いた'],
    'ㅠㅠ · 불평은 빼서(평소와 비교한 점수) 3주씩 고른 뒤': ['minus crying and complaints (vs usual), smoothed over 3 weeks,', '泣き · 不満は引いて（ふだんとの比較）、3週間ずつならしてから'],
    '가장 많은 날을 고릅니다.': ['and picks the busiest day.', 'いちばん多い日を選びます。'],
    '같은 사람의 다른 시기만큼 가까우면 100%, 가장 먼 짝들이 0%.': ['100% = as close as one person over time; 0% = the farthest pairs.', '同じ人の別の時期と同じくらい近ければ100%、いちばん遠いペアが0%。'],
    '공백 직전 3시간 안에 약속 · 도착 말(만나자 · 어디야 · 도착 …)이 있으면 조금 짧아도 셉니다.': ['Shorter gaps count if plans or arrivals were mentioned in the 3 hours before.', '空白の直前3時間に約束 · 到着の言葉（会おう · 今どこ · 着いた …）があれば、少し短くても数えます。'],
    '공백을 제외한 텍스트의 글자 수를 날짜별로 합산해': ['Adds up characters (no spaces) per day', '空白を除いたテキストの文字数を日ごとに合計して'],
    '끝낸 대화는 0.35배로 더하고, 방 전체가 100이 되게 나눈 값이 주도권 지수입니다. 답장 받음은 내 메시지 뒤 5분 안에 다른 사람이 말한 비율입니다.': ['Closing a chat adds 0.35; the room totals 100. "Answered" = someone else spoke within 5 min.', '締めた会話は0.35倍で足し、ルーム全体が100になるように割った値が主導権指数です。「返信あり」は自分のメッセージから5分以内に誰かが話した割合です。'],
    '날짜마다 메시지 수를 세어 한 해의 칸(하루 한 칸, 한 주에 일–토 일곱 칸)에 칠합니다.': ['Counts messages per day and colours a year grid.', '日ごとのメッセージ数を数えて、1年分のマス（1日1マス、1週は日〜土の7マス）に塗ります。'],
    '낮(9–19시)에 대화가 끊긴 시간을 이 방의 평소와 비교해, 아주 긴 공백이 있었던 날을 만난 날로 봅니다.': ['Days with an unusually long daytime silence are counted as meetups.', '昼（9–19時）に会話が途切れた時間をふだんと比べて、とても長い空白があった日を会った日とみなします。'],
    '다른 사람의 메시지 뒤 6시간 안에 보낸 첫 메시지까지 걸린 시간의 평균입니다.': ['Average time to the first message within 6 hours of someone else\'s.', 'ほかの人のメッセージから6時間以内に送った最初のメッセージまでの時間の平均です。'],
    '답장 받은 비율은 대화를 적게 연 사람일수록 방 평균 쪽으로 당겨(베이즈 보정, 가상 대화 8번) 우연을 줄입니다.': ['Answer rates are pulled toward the room average for people who started few chats.', '返信率は、会話を始めた回数が少ない人ほどルーム平均に寄せて（ベイズ補正、仮想の会話8回）、偶然の影響を減らします。'],
    '맥락은 끊기기 전 메시지 15개와 다시 시작한 뒤': ['Context: the 15 messages before the break and the', '話のつながりは、途切れる前の15件と再開後'],
    '방에서 자주 나온 글자 2개 묶음 166가지를 사람 · 달마다 세어 z점수로 바꾸고, 두 사람의 평균 차이를 거리로 씁니다(버로스 델타).': ['Counts 166 common 2-character pairs per person and month, converts to z-scores and uses the mean difference as distance (Burrows\' Delta).', 'トークでよく出る2文字の組み合わせ166種をメンバー · 月ごとに数えてz得点にし、ふたりの平均の差を距離とします（バロウズのデルタ）。'],
    '사람마다 연 대화 수에 답장 받은 비율을 곱해': ['Multiplies chats started by the answer rate', 'メンバーごとに、始めた会話の数に返信率をかけて'],
    '사람마다 하루 평균 메시지 수를, 보통 단톡방 이용자의 하루 메시지 수 분포(추정: 중앙값 하루 8개)와 비교한 값입니다.': ['Daily messages per person vs a typical group-chat user (est. median 8/day).', 'メンバーごとの1日平均メッセージ数を、一般的なグループトーク利用者の分布（推定: 中央値1日8件）と比べた値です。'],
    '우리 방의 1년 글자 수를 만든 분포(단톡방 1년 글자 수가 평균 8만 자 · 표준편차 3.5만 자인 정규분포)에 놓고, 우리 방보다 글자가 많은 방의 비율을 계산합니다.': ['Places our yearly characters on a made-up normal distribution (mean 80k, SD 35k).', 'トークの年間文字数を、作った分布（平均8万字 · 標準偏差3.5万字の正規分布）に置いて、このトークより文字数が多いトークの割合を計算します。'],
    '인당 금액은 방 인원수를 곱하고, 같은 사람이 하루 안에 반복한 같은 금액은 한 번 셉니다.': ['Per-person amounts are multiplied by members; repeats in a day count once.', '1人あたりの金額はメンバー数をかけ、同じ人が1日に繰り返した同じ金額は1回だけ数えます。'],
    '정산 단어와 엔 금액이 함께 적힌 메시지를 합산합니다. 인당 금액은 방 인원수를 곱하고, 같은 사람이 하루 안에 반복한 같은 금액은 한 번 셉니다. 라멘은 한 그릇 1,000円 기준입니다.': ['Adds messages with a split word and a yen amount. Ramen = ¥1,000 a bowl.', '割り勘の言葉と円の金額が一緒に書かれたメッセージを合計します。1人あたりの金額はメンバー数をかけ、同じ人が1日に繰り返した同じ金額は1回だけ数えます。ラーメンは1杯1,000円で計算。'],
    '주마다 웃음 · 좋은 말은 더하고': ['Adds laughs and good words per week,', '週ごとに笑い · いい言葉は足して'],
    '지도 · 3D는 그 거리를 펼친 그림(다차원 척도법)입니다.': ['The map and 3D view spread out those distances (MDS).', 'マップ · 3Dはその距離を広げた図（多次元尺度構成法）です。'],
    '하루 평균은 첫 메시지일부터 마지막 메시지일까지, 메시지가 없는 날도 포함해': ['Daily average runs from the first to the last message day, quiet days included,', '1日平均は最初のメッセージの日から最後の日まで、メッセージがない日も含めて'],
    '이 방 시상식': ['Room awards', 'このトークの授賞式'],
    '올해의 듀오': ['Duo of the year', '今年のベストコンビ'],
    '이 방의 방장': ['Room host', 'このトークの主'],
    '이방의 방장': ['Room host', 'このトークの主'],
    '생사확인 필요': ['Proof of life needed', '生存確認が必要'],
    '생사확인필요': ['Proof of life needed', '生存確認が必要'],
    '통계자료 보기 →': ['See the stats →', '統計を見る →'],
    '주고받은 답장': ['Replies traded', 'やりとりした返信'],
    '다른 사람보다': ['Than with others', 'ほかの人より'],
    '둘만 떠든 날': ['Days just the two talked', 'ふたりだけで話した日'],
    '최장 핑퐁': ['Longest rally', '最長ラリー'],
    '먼저 말 건 횟수': ['Times they spoke first', '先に話しかけた回数'],
    '30분 안에 답이 온 비율': ['Answered within 30 min', '30分以内に返事が来た割合'],
    '이름 불린 횟수': ['Times named', '名前を呼ばれた回数'],
    '소식 없음': ['No news', '音沙汰なし'],
    '그사이 쌓인 메시지': ['Messages since', 'そのあいだにたまったメッセージ'],
    '마지막 말': ['Last words', '最後のひとこと'],
    '나타난 날': ['Days seen', '現れた日'],
    '생사 불명': ['Whereabouts unknown', '生死不明'],
    '누가 누구와 답장을 주고받는지': ['Who replies to whom', '誰が誰と返信し合っているか'],
    '둘만 있어도 이 방은 돌아갑니다.': ['The room runs on these two alone.', 'ふたりだけでも、このトークは回ります。'],
    '한 명이 말하면 한 명이 받는, 올해의 핑퐁 콤비.': ['One serves, one returns: this year\'s ping-pong duo.', 'ひとりが打てばひとりが返す、今年のラリーコンビ。'],
    '둘이 조용하면 방 전체가 조용해져요.': ['When these two go quiet, so does the room.', 'ふたりが静かだと、トーク全体が静かになる。'],
    '서로의 메시지 알림은 꺼 둘 수 없는 사이.': ['Can\'t mute each other.', 'お互いの通知だけはオフにできない仲。'],
    '조용한 방에 불을 켜는 사람.': ['Turns the lights on in a quiet room.', '静かなトークに明かりをつける人。'],
    '이 사람이 말을 걸어야 방이 깨어나요.': ['The room wakes when they speak.', 'この人が話しかけると、トークが目を覚ます。'],
    '대화의 시작 버튼, 올해도 이 사람.': ['The start button, again this year.', '会話のスタートボタン、今年もこの人。'],
    '아무도 말 안 할 때 먼저 말하는 용기.': ['Brave enough to speak first.', '誰も話さないときに、先に話す勇気。'],
    '읽고만 있는 걸로 믿겠습니다.': ['We\'ll assume they\'re reading.', '読んでるだけだと信じてます。'],
    '살아 있다면 ㅋ 하나만 보내 주세요.': ['If alive, send one laugh.', '生きてたら「笑」ひとつだけ送ってください。'],
    '다들 걱정하고 있어요. 조금은요.': ['Everyone\'s worried. A little.', 'みんな心配してます。ちょっとだけ。'],
    '1년에 몇 번 안 나타나는 희귀종.': ['A rare species, seen a few times a year.', '1年に数回しか現れない希少種。'],
    '나타날 때마다 작은 이벤트예요.': ['Every appearance is an event.', '現れるたびに、ちょっとしたイベント。'],
    '이 방의 전설로 남을 사람.': ['A legend of this room.', 'このトークの伝説になる人。'],
    '단톡 칭호 심의위원회': ['Group Chat Title Committee', 'グループトーク称号審議委員会'],
    '단톡방 인사처': ['Group Chat HR', 'グループトーク人事部'],
    '단톡 실종자 수색대': ['Missing Members Search Team', 'グループトーク行方不明者捜索隊'],
    '단톡 커플매니저 협회': ['Group Chat Matchmakers', 'グループトーク仲人協会'],
    '칭호수여증 ·': ['Title certificate ·', '称号授与証 ·'],
    '임명장': ['Appointment', '任命状'],
    '통지서': ['Notice', '通知書'],
    '대화 시동': ['Chats started', '会話のスタート'],
    '답 받은 시동': ['Starts that got replies', '返事があったスタート'],
    '조용한 방 깨운 날': ['Days they woke the room', '静かなトークを起こした日'],
    '대화 마지막 말': ['Last word of a chat', '会話の最後のひとこと'],
    '긴 메시지': ['Long messages', '長いメッセージ'],
    'ㅋ 메시지': ['Laugh messages', '笑いのメッセージ'],
    'ㅋ 들어간 메시지': ['Messages with a laugh', '笑いの入ったメッセージ'],
    '사진': ['Photos', '写真'],
    '질문': ['Questions', '質問'],
    '정산 얘기': ['Split talk', '割り勘の話'],
    '평균 마지막 메시지': ['Average last message', '最後のメッセージの平均'],
    '평균 첫 메시지': ['Average first message', '最初のメッセージの平均'],
    '답장 평균': ['Average reply', '返信の平均'],
    '1분 이내': ['Under 1 min', '1分以内'],
    '긴 메시지 비율': ['Long-message share', '長いメッセージの割合'],
    '두 글자 이하 메시지': ['Messages of 2 chars or less', '2文字以下のメッセージ'],
    '사진 비율': ['Photo share', '写真の割合'],
    '물음표 메시지': ['Question-mark messages', '？つきのメッセージ'],
    '5개 이상 연속': ['5+ in a row', '5件以上の連投'],
    '이모티콘 비율': ['Sticker share', 'スタンプの割合'],
    '마지막 메시지': ['Last message', '最後のメッセージ'],
    '올해 출석': ['Days present this year', '今年の出席'],
    '방 활동일': ['Room\'s active days', 'トークの活動日'],
    '평소 말투': ['Usual phrasing', 'いつもの話し方'],
    '번': ['times', '回'],
    '개': ['', '件'],
    '장': ['', '枚'],
    '명': ['people', '人'],
    '자': ['chars', '字'],
    '분': ['min', '分']
  };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var en = 1, ja = 2;
  /* 숫자가 섞인 글: [정규식, English, 日本語] ($1…, 또는 함수) */
  var PAT = [
    [/^(.+) 님은 위 기록에 따라 올해 이 방에서 이렇게 불립니다\.$/, '$1 is hereby known in this room as follows.', '$1さんは上の記録により、今年このトークでこう呼ばれます。'],
    [/^([\d.]+)배 잘 이어짐$/, '$1× more connected', '$1倍よくつながる'],
    [/^‘(.+)’로 연 대화$/, 'Chats opened with "$1"', '「$1」で始めた会話'],
    [/^대화 여는 말 ([\d,]+)번$/, 'Opened chats $1 times', '会話の始まり $1回'],
    [/^([\d,]+)일째$/, 'Day $1', '$1日目'], [/^([\d,]+)일 전$/, '$1 days ago', '$1日前'],
    [/^메시지 ([\d,]+)개 \(방 1위\)$/, '$1 messages (#1)', 'メッセージ$1件（トーク1位）'],
    [/^([\d,]+)개 \(방 1위\)$/, '$1 (#1)', '$1件（トーク1位）'],
    /* 일본어 화면 보강 (Hans 12-24): 그림 칸 설명 · 기간 · 돈 */
    [/^(\d+)\/(\d+) · ([\d,]+)(개|자|번|장)$/, '$1/$2 · $3', function (m) { return m[1] + '/' + m[2] + ' · ' + m[3] + ({ '개': '件', '자': '字', '번': '回', '장': '枚' })[m[4]]; }],
    [/^(\d+)월 · 사진 ([\d,]+)장$/, function (m) { return MON[m[1] - 1] + ' · ' + m[2] + ' photos'; }, '$1月 · 写真$2枚'],
    [/^(\d+)월 · ([\d,]+)(개|자|원|円|번|장)$/, function (m) { return MON[m[1] - 1] + ' · ' + m[2] + ({ '원': ' won', '円': ' yen' }[m[3]] || ''); }, function (m) { return m[1] + '月 · ' + m[2] + ({ '개': '件', '자': '字', '원': 'ウォン', '円': '円', '번': '回', '장': '枚' })[m[3]]; }],
    [/^(\d+)월 ([\d,]+)번$/, function (m) { return MON[m[1] - 1] + ' · ' + m[2]; }, '$1月 $2回'],
    [/^([일월화수목금토]) (\d+)시 ([\d,]+)개$/, function (m) { return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']['일월화수목금토'.indexOf(m[1])] + ' ' + m[2] + ':00 · ' + m[3]; }, function (m) { return '日月火水木金土'['일월화수목금토'.indexOf(m[1])] + ' ' + m[2] + '時 · ' + m[3] + '件'; }],
    [/^([<\d+–-][\d+–-]*) · ([\d,]+)번$/, '$1 · $2', '$1 · $2回'],
    [/^(\d+)시$/, '$1:00', '$1時'],
    [/^(?=\d)(?:(\d+)일)? ?(?:(\d+)시간)? ?(?:(\d+)분)?$/, function (m) { return [m[1] ? m[1] + 'd' : '', m[2] ? m[2] + 'h' : '', m[3] ? m[3] + 'm' : ''].filter(Boolean).join(' '); }, function (m) { return (m[1] ? m[1] + '日' : '') + (m[2] ? m[2] + '時間' : '') + (m[3] ? m[3] + '分' : ''); }],
    [/^([\d.,]+)만 원$/, '₩$1万', '$1万ウォン'], [/^([\d.,]+)만 円$/, '¥$1万', '$1万円'], [/^([\d,]+)원$/, '₩$1', '$1ウォン'], [/^([\d,]+)円$/, '¥$1', '$1円'],
    [/^1년 글자 수 ([\d,]+)자 · 단톡방 100곳 중 (\d+)등쯤$/, '$1 chars this year · about #$2 of 100 chats', '年間 $1字 · グループトーク100個中 $2位くらい'],
    [/^(\d+)월이 가장 힘들었어요(?: · (.+))?$/, function (m) { return MON[m[1] - 1] + ' was the hardest' + (m[2] ? ' · ' + tr(m[2]) : ''); }, function (m) { return m[1] + '月がいちばんしんどかった' + (m[2] ? ' · ' + tr(m[2]) : ''); }],
    [/^(\d+)월이 가장 즐거웠어요$/, function (m) { return MON[m[1] - 1] + ' was the happiest'; }, '$1月がいちばん楽しかった'],
    [/^([\d.]+)% · (\d{4})년 (\d+)월$/, function (m) { return m[1] + '% · ' + MON[m[3] - 1] + ' ' + m[2]; }, '$1% · $2年$3月'],
    [/^(\d\d:\d\d)부터 (\d\d:\d\d)까지 ([\d,]+)개$/, '$1–$2 · $3 messages', '$1〜$2 · $3件'],
    [/^ㅋ를 (?:한 줄로 )?이으면 ([\d.,]+m)$/, 'All laughs in a line: $1', '「笑」を1列に並べると$1'],
    [/^말풍선을 쌓으면 아파트 약 ([\d,]+)층$/, 'Stacked messages: about $1 floors', '吹き出しを積むとマンション約$1階分'],
    [/^배터리 약 ([\d.]+)%p 소모$/, 'About $1 pts of battery', 'バッテリー約$1%p消費'],
    [/^분포에서 상위 ([\d.]+)%$/, 'Top $1% of the spread', '分布で上位$1%'],
    [/^([\d,]+)개 영문자 · ([\d.]+%)$/, '$1 letters · $2', '英字$1字 · $2'],
    [/^상위 ([\d.]+)% · 하루 ([\d.,]+)개$/, 'Top $1% · $2 a day', '上位$1% · 1日$2件'],
    [/^평균 (.+) · ([\d,]+)번$/, function (m) { return 'Avg ' + tr(m[1]) + ' · ' + m[2]; }, function (m) { return '平均' + tr(m[1]) + ' · ' + m[2] + '回'; }],
    [/^답장까지 평균 (.+)$/, function (m) { return 'Avg reply ' + tr(m[1]); }, function (m) { return '返信まで平均' + tr(m[1]); }],
    [/^평균 (\d.*)$/, function (m) { return 'Avg ' + tr(m[1]); }, function (m) { return '平均' + tr(m[1]); }],
    [/^대화를 가장 많이 여는 사람 · ([\d,]+)번$/, 'Starts the most chats · $1', '会話をいちばん始める人 · $1回'],
    [/^가장 오래 못 만난 기간 ([\d,]+)일$/, 'Longest without meeting: $1 days', 'いちばん長く会えなかった期間 $1日'],
    [/^하루 ([\d.,]+)번$/, '$1 a day', '1日$1回'], [/^약 ([\d,]+)번$/, 'About $1 times', '約$1回'],
    [/^하루 ([\d,]+)자는$/, '$1 chars a day is', '1日$1字は'],
    [/^한 줄로 이으면 ([\d.,]+m) · 운동장 ([\d.,]+)바퀴$/, 'In one line: $1 · $2 track laps', '1列に並べると$1 · トラック$2周'],
    [/^([일월화수목금토])요일 · ([\d,]+)자 · 전체 글자 수의 ([\d.]+%)$/, function (m) { return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']['일월화수목금토'.indexOf(m[1])] + ' · ' + m[2] + ' chars · ' + m[3] + ' of all'; }, function (m) { return '日月火水木金土'['일월화수목금토'.indexOf(m[1])] + '曜日 · ' + m[2] + '字 · 全体の' + m[3]; }],
    [/^▲ ([\d.]+)배$/, '▲ $1×', '▲ $1倍'],
    [/^(.+) 지우기$/, 'Remove $1', '$1 を削除'],
    [/^라멘 ([\d,]+)그릇$/, '$1 bowls of ramen', 'ラーメン$1杯'], [/^1칸 = ([\d,]+)그릇$/, '1 tile = $1 bowls', '1マス = $1杯'], [/^([\d,]+)그릇$/, '$1 bowls', '$1杯'],
    [/^뿌링클 순살 ([\d,]+)개$/, '$1 boneless chickens', '骨なしチキン$1羽'],
    [/^(.+)의 (.+) 사이$/, '$1 · $2', '$1の$2のあいだ'],
    [/^(\d+)월 (\d+)일$/, function (m) { return MON[m[1] - 1] + ' ' + m[2]; }, '$1月$2日'],
    [/^(\d+)월 (\d+)일–(\d+)월 (\d+)일$/, function (m) { return MON[m[1] - 1] + ' ' + m[2] + '–' + MON[m[3] - 1] + ' ' + m[4]; }, '$1月$2日–$3月$4日'],
    [/^(\d{4})\. (\d+)\. (\d+)\.$/, '$1-$2-$3', '$1年$2月$3日'],
    [/^(\d{4})\. (\d+)\. (\d+)\. ~ (\d{4})\. (\d+)\. (\d+)\.$/, '$1-$2-$3 ~ $4-$5-$6', '$1年$2月$3日 〜 $4年$5月$6日'],
    [/^(\d+)월$/, function (m) { return MON[m[1] - 1]; }, '$1月'],
    [/^(\d+)위$/, '#$1', '$1位'],
    [/^(\d+)개 통계$/, '$1 stats', '統計$1件'],
    [/^(\d+)명 중 (\d+)위$/, '#$2 of $1', '$1人中$2位'],
    [/^(\d+)명 중 (\d+)명$/, '$2 of $1', '$1人中$2人'],
    [/^최장 ([\d,]+)(일|주) · 총 ([\d,]+)번 이어짐$/, function (m) { return 'Longest ' + m[1] + (m[2] === '일' ? ' days' : ' wks') + ' · ' + m[3] + ' streaks'; }, function (m) { return '最長' + m[1] + (m[2] === '일' ? '日' : '週') + ' · 計' + m[3] + '回'; }],
    [/^([\d,]+)(일|주) 쉼$/, function (m) { return m[1] + (m[2] === '일' ? 'd' : 'w') + ' off'; }, function (m) { return m[1] + (m[2] === '일' ? '日' : '週') + '休み'; }],
    [/^기준 (.+) (이상|이하) · 내 기록 (.+)$/, function (m) { return 'Bar ' + tr(m[1]) + (m[2] === '이상' ? '+' : ' or less') + ' · mine ' + tr(m[3]); }, function (m) { return '基準 ' + tr(m[1]) + (m[2] === '이상' ? '以上' : '以下') + ' · 自分 ' + tr(m[3]); }],
    [/^┆ 발급 기준 (.+)$/, '┆ Bar $1', '┆ 発行基準 $1'],
    [/^([\d.]+)배\+?$/, '$1×', '$1倍'], [/^10배\+$/, '10×+', '10倍+'],
    [/^발급 순번 #([\d,]+)$/, 'Serial #$1', '発行番号 #$1'],
    [/^제 2026-(\d+)호$/, 'No. 2026-$1', '第2026-$1号'],
    [/^(칭호 수여|표창 대상|인증 대상|진단 대상) · (.+)$/, function (m) { return ({ '칭호 수여': 'Granted to ', '표창 대상': 'Awarded to ', '인증 대상': 'Certified: ', '진단 대상': 'Patient: ' })[m[1]] + m[2]; }, function (m) { return ({ '칭호 수여': '授与 · ', '표창 대상': '表彰 · ', '인증 대상': '認証 · ', '진단 대상': '診断 · ' })[m[1]] + m[2]; }],
    [/^피고발인 (.+)$/, 'Accused: $1', '被告発人 $1'],
    [/^수령인 (.+) \(인\)$/, 'Recipient $1 (seal)', '受領者 $1 (印)'],
    [/^가상 대화법 제(\d+)조 제(\d+)항$/, 'Fictional Chat Act Art. $1 §$2', '架空会話法 第$1条 第$2項'],
    [/^K-CHAT-(\d+) · 중증도 (.+)$/, 'K-CHAT-$1 · severity $2', 'K-CHAT-$1 · 重症度 $2'],
    // 대결
    [/^ROUND (\d+) \/ (\d+)$/, 'ROUND $1 / $2', 'ROUND $1 / $2'],
    [/^말풍선 ([\d,]+)개$/, '$1 messages', '吹き出し$1個'],
    // 단위가 붙은 숫자
    [/^([\d,.]+)개$/, '$1', '$1件'], [/^([\d,.]+)장$/, '$1', '$1枚'], [/^([\d,.]+)자$/, '$1 chars', '$1字'], [/^([\d,.]+)일$/, '$1 days', '$1日'],
    [/^([\d,.]+)주$/, '$1 wks', '$1週'], [/^([\d,.]+)회$/, '$1×', '$1回'], [/^([\d,.]+)명$/, '$1 people', '$1人'], [/^([\d,.]+)분$/, '$1 min', '$1分'],
    [/^([\d,.]+)건$/, '$1', '$1件'], [/^([\d,.]+)시간$/, '$1 h', '$1時間'], [/^([\d,.]+)연속$/, '$1 in a row', '$1連続'],
    [/^([\d,.]+)개 · ([\d,.]+)일( · 자격 미달)?$/, function (m) { return m[1] + ' msgs · ' + m[2] + ' days' + (m[3] ? ' · not eligible' : ''); }, function (m) { return m[1] + '件 · ' + m[2] + '日' + (m[3] ? ' · 対象外' : ''); }],
    [/^신청 가능 · (\d+)명$/, '$1 eligible', '申請可 · $1人'],
    [/^(인증서|진단서) · (.+) · (\d+) \/ (\d+)$/, function (m) { return (m[1] === '인증서' ? 'Certificates' : 'Diagnoses') + ' · ' + m[2] + ' · ' + m[3] + ' / ' + m[4]; }, function (m) { return (m[1] === '인증서' ? '証明書' : '診断書') + ' · ' + m[2] + ' · ' + m[3] + ' / ' + m[4]; }],
    [/^표창장 · 채팅방 공통 · (\d+) \/ (\d+)$/, 'Awards · whole room · $1 / $2', '表彰状 · ルーム共通 · $1 / $2'],
    [/^인증서 심사 중 · (\d)\/5 ?(.*)$/, function (m) { return 'Reviewing · ' + m[1] + '/5 ' + tr(m[2]); }, function (m) { return '審査中 · ' + m[1] + '/5 ' + tr(m[2]); }],
    [/^분석 완료 · (\d+)명$/, 'Done · $1 people', '分析完了 · $1人'],
    [/^메시지 ([\d,]+)개$/, '$1 messages', 'メッセージ $1件'],
    [/^([\d,]+)명$/, '$1 people', '$1人'],
    [/^마지막 (\d{4}-\d{2}-\d{2})$/, 'Last $1', '最終 $1'],
    [/^대화방 ([\d,]+)개 · 분석 가능 ([\d,]+)개$/, '$1 rooms · $2 ready', '$1ルーム · 分析可 $2'],
    [/^(압도도|희귀도|재미) ([\d.]+)$/, function (m) { return tr(m[1]) + ' ' + m[2]; }, function (m) { return tr(m[1]) + ' ' + m[2]; }],
    [/^(\d+)월 (\d+)일 ~ (\d+)월 (\d+)일$/, function (m) { return MON[m[1] - 1] + ' ' + m[2] + ' ~ ' + MON[m[3] - 1] + ' ' + m[4]; }, '$1月$2日 〜 $3月$4日'],
    [/^(\d{4})\. (\d+)\. (\d+)\. (\d+:\d+)$/, '$1-$2-$3 $4', '$1年$2月$3日 $4'],
    [/^최초 확인 기록 (.+) · (.+) 기준$/, function (m) { return 'First record ' + tr(m[1]) + ' · as of ' + tr(m[2]); }, function (m) { return '最初の記録 ' + tr(m[1]) + ' · ' + tr(m[2]) + ' 時点'; }],
    [/^첫 메시지 · (.+)$/, 'First message · $1', '最初のメッセージ · $1'],
    [/^([\d,]+)자 · 전체 글자 수의 ([\d.]+%)$/, '$1 chars · $2 of all', '$1字 · 全体の$2'],
    [/^(\d+)월 (\d+)%$/, function (m) { return MON[m[1] - 1] + ' ' + m[2] + '%'; }, '$1月 $2%'],
    [/^(\d+)명이 보낸 2026년 메시지 전체$/, 'All 2026 messages from $1 people', '$1人が送った2026年の全メッセージ'],
    [/^(.+)의 메시지 · (.+)$/, function (m) { return m[1] + ' · ' + tr(m[2]); }, function (m) { return m[1] + 'のメッセージ · ' + tr(m[2]); }],
    [/^(.+)부터 10분 이내$/, function (m) { return '10 min from ' + tr(m[1]); }, function (m) { return tr(m[1]) + 'から10分'; }],
    [/^한 줄씩 위로 쌓으면 약 (.+)$/, 'Stacked one per line: about $1', '1行ずつ積むと約$1'],
    [/^([\d,]+)자를 한 줄로 이은 길이$/, '$1 chars in one line', '$1字を1行につなげた長さ'],
    [/^정산 추정액 ([\d,]+)원$/, 'About ₩$1 split', '割り勘の推定額 $1ウォン'],
    [/^50m 수영장 약 ([\d.]+)개 길이$/, 'About $1 × 50 m pools', '50mプール約$1個分'],
    [/^가장 활발한 시간: ([\d,]+)개$/, 'Peak hour: $1 messages', 'いちばん活発な時間: $1件'],
    [/^가장 뜨거운 시간 · ([\d,]+)개$/, 'Busiest hour · $1 messages', 'いちばん熱い時間 · $1件'],
    [/^([일월화수목금토])요일 (\d+)시$/, function (m) { return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']['일월화수목금토'.indexOf(m[1])] + ' ' + m[2] + ':00'; }, function (m) { return '日月火水木金土'['일월화수목금토'.indexOf(m[1])] + '曜日 ' + m[2] + '時'; }],
    [/^가장 활발한 달은 (\d+)월 \(([\d,]+)자\)$/, function (m) { return 'Busiest month: ' + MON[m[1] - 1] + ' (' + m[2] + ' chars)'; }, 'いちばん活発な月は$1月($2字)'],
    [/^답장까지 보통 (.+)$/, 'Usually replies in $1', '返信までふつう$1'],
    [/^상위 ([\d.]+)% · 하루 평균 ([\d.,]+)개$/, 'Top $1% · $2 a day', '上位$1% · 1日平均$2件'],
    [/^상위 ([\d.]+)%$/, 'Top $1%', '上位$1%'],
    [/^예전 인증서 기준을 통과한 기록 ([\d,]+)개 · 카드 뒤에서 전체 보기$/, '$1 old certificate records · see all on the back', '昔の証明書の基準を超えた記録 $1件 · 裏面で全部見る'],
    [/^([\d,]+)자 · 200자 원고지 기준$/, '$1 chars · 200-char sheets', '$1字 · 200字原稿用紙換算'],
    [/^([\d,]+)자 · ([\d.]+%)$/, '$1 chars · $2', '$1字 · $2'],
    [/^광고 영역(.*)$/, function (m) { return 'Ad' + m[1].replace('페이지 하단', 'bottom'); }, function (m) { return '広告' + m[1].replace('페이지 하단', 'ページ下'); }],
    [/^페이지 이동 시 표시 · 테스트 자리$/, 'Shown between pages · placeholder', 'ページ移動時に表示 · テスト枠'],
    [/^약 ([\d.]+)cm$/, '≈ $1 cm', '約$1cm'], [/^1분에 ([\d.]+)개$/, '$1 / min', '1分に$1件'],
    [/^나머지 (\d+)%$/, 'Rest $1%', 'その他 $1%'], [/^상위 (\d+)%$/, 'Top $1%', '上位 $1%'], [/^([\d,]+) \/ 365일$/, '$1 / 365 days', '$1 / 365日'],
    [/^● 1개 = 말풍선 ([\d,]+)개$/, '● = $1 messages', '● 1個 = 吹き出し$1個'],
    /* 통계 그래프 키트 (statviz.js) */
    [/^1칸 = (수영장|사진|말풍선|영화|메시지) ([\d,]+)(개|장|편)$/, function (m) { return '1 tile = ' + m[2] + ' ' + ({ '수영장': 'pool', '사진': 'photo', '말풍선': 'message', '영화': 'film', '메시지': 'message' })[m[1]] + (m[2] === '1' ? '' : 's'); }, function (m) { return '1マス = ' + ({ '수영장': 'プール', '사진': '写真', '말풍선': '吹き出し', '영화': '映画', '메시지': 'メッセージ' })[m[1]] + m[2] + ({ '개': '個', '장': '枚', '편': '本' })[m[3]]; }],
    [/^1칸 = ([\d,]+)(층|바퀴|마리|번)$/, function (m) { var u = { '층': 'floor', '바퀴': 'lap', '마리': 'chicken', '번': 'time' }[m[2]]; return '1 tile = ' + m[1] + ' ' + u + (m[1] === '1' ? '' : 's'); }, function (m) { return '1マス = ' + m[1] + ({ '층': '階', '바퀴': '周', '마리': '羽', '번': '回' })[m[2]]; }],
    [/^상자 1개 = ([\d,]+)층$/, function (m) { return '1 box = ' + m[1] + ' floor' + (m[1] === '1' ? '' : 's'); }, '箱1個 = $1階'], [/^약 ([\d,]+)층$/, 'About $1 floors', '約$1階'], [/^1층$/, 'Floor 1', '1階'],
    [/^레인 1줄 = ([\d,]+)바퀴$/, function (m) { return '1 lane = ' + m[1] + ' lap' + (m[1] === '1' ? '' : 's'); }, 'レーン1本 = $1周'], [/^([\d.,]+)바퀴$/, '$1 laps', '$1周'], [/^400m 트랙$/, '400 m track', '400mトラック'],
    [/^(.+) 넘음$/, function (m) { return 'Past ' + tr(m[1]); }, function (m) { return tr(m[1]) + '超え'; }],
    [/^시작 (\d\d:\d\d)$/, 'Start $1', '開始 $1'], [/^끝 (\d\d:\d\d)$/, 'End $1', '終了 $1'], [/^([\d,]+)개 메시지 · (\d+)명$/, '$1 messages · $2 people', 'メッセージ$1件 · $2人'],
    [/^지금 말투가 (\d+)% 닮았어요(?: · 처음 (\d+)%)?$/, function (m) { return 'Styles ' + m[1] + '% alike now' + (m[2] ? ' · ' + m[2] + '% at first' : ''); }, function (m) { return 'いま話し方が' + m[1] + '%似ている' + (m[2] ? ' · 最初は' + m[2] + '%' : ''); }],
    [/^가장 많이 닮아진 짝 · (.+) (\d+)% → (\d+)%$/, 'Grew most alike · $1 $2% → $3%', 'いちばん似てきたペア · $1 $2% → $3%'],
    [/^([\d.,]+)만 자$/, function (m) { var n = parseFloat(m[1].replace(/,/g, '')) * 10000; return (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : Math.round(n / 1000) + 'K') + ' chars'; }, '$1万字'],
    [/^(.+)까지 ([\d.]+)% 남음(?: · 이 속도면 (\d+)년 (\d+)월)?$/, function (m) { return m[2] + '% to ' + tr(m[1]) + (m[3] ? ' · at this pace ' + MON[m[4] - 1] + ' ' + m[3] : ''); }, function (m) { return tr(m[1]) + 'まで残り' + m[2] + '%' + (m[3] ? ' · このペースなら' + m[3] + '年' + m[4] + '月' : ''); }],
    [/^(.+) ([\d.]+)권$/, function (m) { return tr(m[1]) + ' × ' + m[2]; }, function (m) { return tr(m[1]) + ' ' + m[2] + '冊分'; }],
    [/^아파트 약 ([\d,]+)층 높이$/, 'About $1 apartment floors', 'マンション約$1階分'],
    [/^400m 트랙 약 ([\d.,]+)바퀴$/, 'About $1 laps of a 400 m track', '400mトラック約$1周'],
    [/^50m 수영장 약 ([\d.,]+)개$/, 'About $1 × 50 m pools', '50mプール約$1個分'],
    [/^사진 ([\d,]+)장$/, '$1 photos', '写真$1枚'], [/^이날 사진 ([\d,]+)장$/, '$1 photos that day', 'この日の写真$1枚'],
    [/^분당 ([\d.,]+)개$/, '$1 / min', '1分に$1件'], [/^1분에 약 ([\d.,]+)개$/, 'About $1 / min', '1分に約$1件'],
    [/^전체의 ([\d.]+)%$/, '$1% of all', '全体の$1%'], [/^약 ([\d.]+)%p$/, 'About $1 pts', '約$1%p'],
    [/^(\d+) \/ (\d+)명$/, '$1 / $2', '$1 / $2人'],
    [/^가장 긴 말풍선 = 보통 말풍선 약 ([\d.,]+)개$/, 'Longest = about $1 typical messages', '最長 = ふつうの吹き出し約$1個'],
    [/^어벤져스: 엔드게임 약 ([\d.,]+)편$/, 'About $1 × Avengers: Endgame', 'アベンジャーズ/エンドゲーム約$1本'],
    [/^뿌링클 순살 ([\d,]+)마리$/, '$1 boneless chickens', '骨なしチキン$1羽'],
    [/^불린 횟수 ([\d,]+)번$/, 'Tagged $1 times', '呼ばれた回数 $1回'], [/^([\d,]+)번$/, '$1 times', '$1回'],
    [/^나머지 ([\d.]+)%$/, 'Rest $1%', 'その他 $1%'],
    [/^(.+) · (.+) 닮은 정도$/, '$1 · $2 similarity', '$1 · $2 似ている度合い'],
    [/^(\d+) \/ (\d+)$/, '$1 / $2', '$1 / $2']
  ];

  var CONTENT = (window.IB_CONTENT && window.IB_CONTENT[lang]) || {};
  var col = lang === 'en' ? en : ja;
  function lookup(s) {
    if (Object.prototype.hasOwnProperty.call(CONTENT, s) && CONTENT[s]) return CONTENT[s];
    var u = UI[s]; if (u && u[col - 1]) return u[col - 1];
    return null;
  }
  function tr(s) {
    if (lang === 'ko' || !s) return s;
    var hit = lookup(s); if (hit != null) return hit;
    for (var i = 0; i < PAT.length; i++) {
      var p = PAT[i], m = p[0].exec(s); if (!m) continue;
      var out = p[col];
      if (typeof out === 'function') return out(m);
      return out.replace(/\$(\d)/g, function (_, k) { var v = m[+k]; return v && v !== s ? tr(v) : v; });
    }
    return s;
  }
  IB.t = function (s, vars) { var r = lang === 'ko' ? s : (lookup(s) || tr(s)); if (vars) r = r.replace(/\{(\w+)\}/g, function (_, k) { return vars[k] == null ? '' : vars[k]; }); return r; };
  IB.tc = function (s) { return tr(s); };

  /* ---------- 화면에 그려진 글 바꾸기 ---------- */
  var HANGUL = /[가-힣]/, ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];
  function textNode(n) {
    var v = n.nodeValue; if (!v || !HANGUL.test(v)) return;
    if (n.parentNode && n.parentNode.closest && n.parentNode.closest('[data-no-i18n]')) return;
    var a = v.match(/^\s*/)[0], z = v.match(/\s*$/)[0], core = v.trim(), out = tr(core);
    if (out !== core) n.nodeValue = a + out + z;
  }
  function el(e) {
    if (e.nodeType !== 1) return;
    if (e.closest && e.closest('script,style,[data-no-i18n]')) return;
    ATTRS.forEach(function (k) { var v = e.getAttribute && e.getAttribute(k); if (v && HANGUL.test(v)) { var o = tr(v.trim()); if (o !== v.trim()) e.setAttribute(k, o); } });
    var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    for (var n = w.currentNode; n; n = w.nextNode()) {
      if (n.nodeType === 3) { var p = n.parentNode; if (p && /^(SCRIPT|STYLE)$/.test(p.nodeName)) continue; textNode(n); }
      else if (n !== e) ATTRS.forEach(function (k) { var v = n.getAttribute(k); if (v && HANGUL.test(v)) { var o = tr(v.trim()); if (o !== v.trim()) n.setAttribute(k, o); } });
    }
  }
  IB.translate = function (root) { if (lang !== 'ko') el(root || document.body); };
  /* 엔진이 만든 일본어(방 이름 · 칭호 · 꼬리표)를 사전에 더함 (Hans 12-24): 한국어 → name_ja · title_ja · label_ja */
  IB.learn = function (map) { if (lang !== 'ja' || !map) return; for (var k in map) if (map[k]) CONTENT[k] = map[k]; if (document.body) el(document.body); };
  IB.learnRoom = function (card) {
    if (lang !== 'ja' || !card) return;
    var add = function (k, v) { if (k && v) CONTENT[k] = v; };
    add(card.name, card.name_ja);
    (card.titles || []).forEach(function (t) { add(t.title, t.title_ja); add(t.name + '의 ' + t.title, t.title_ja && t.name + 'の' + t.title_ja); });
    (card.tags || []).forEach(function (t) { add(t.label, t.label_ja); });
    if (document.body) el(document.body);
  };

  /* ---------- 언어 바꾸기 ---------- */
  IB.setLang = function (l) {
    try { localStorage.setItem('ibang-lang', l); } catch (e) {}
    var u = new URL(location.href); u.searchParams.set('lang', l); location.href = u.toString();
  };
  /* 언어 선택은 홈(자리 [data-lang-slot]가 있는 화면)에서만. 다른 화면은 고른 언어를 그대로 따름 */
  function switcher() {
    var slot = document.querySelector('[data-lang-slot]');
    if (!slot || document.querySelector('.ib-lang')) return;
    var box = document.createElement('div'); box.className = 'ib-lang'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Language'); box.setAttribute('data-no-i18n', '');
    box.innerHTML = [['ko', '한'], ['en', 'EN'], ['ja', '日']].map(function (x) { return '<button type="button" lang="' + x[0] + '" aria-pressed="' + (x[0] === lang) + '" data-l="' + x[0] + '">' + x[1] + '</button>'; }).join('');
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (b && b.dataset.l !== lang) IB.setLang(b.dataset.l); });
    slot.appendChild(box);
  }
  var css = document.createElement('style');
  css.textContent = '.ib-lang{display:inline-flex;gap:2px;padding:3px;border-radius:999px;background:rgba(0,0,0,.28);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}' +
    '.ib-lang.float{position:fixed;left:12px;bottom:12px;z-index:40}' +
    '.ib-lang button{min-width:34px;min-height:30px;padding:0 8px;border:0;border-radius:999px;background:transparent;color:#fff;font:700 12px/1 "Noto Sans KR",system-ui,sans-serif;cursor:pointer;opacity:.75}' +
    '.ib-lang button[aria-pressed=true]{background:#fff;color:#272727;opacity:1}' +
    'html:lang(ja) body{font-family:"Noto Sans JP","Noto Sans KR",system-ui,sans-serif}html:lang(en) div.top>h1{font-size:clamp(44px,9.2vw,134px);letter-spacing:-.045em}html:lang(ja) div.top>h1{font-size:clamp(34px,6.6vw,96px);letter-spacing:-.04em}@media(max-width:700px){html:lang(ja) div.top>h1{font-size:7.4vw}html:lang(en) div.top>h1{font-size:9.6vw}}';
  document.head.appendChild(css);
  if (lang === 'ja') { var lk = document.createElement('link'); lk.rel = 'stylesheet'; lk.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&display=swap'; document.head.appendChild(lk); }

  function start() {
    switcher();
    if (lang === 'ko') return;
    if (document.title && HANGUL.test(document.title)) document.title = lookup(document.title) || document.title.split(' · ').map(tr).join(' · ');
    el(document.body);
    var pend = [], sched = false;
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === 'characterData') pend.push(m.target);
        else if (m.type === 'attributes') pend.push(m.target);
        else m.addedNodes.forEach(function (n) { pend.push(n); });
      });
      if (sched) return; sched = true;
      requestAnimationFrame(function () { sched = false; var list = pend; pend = []; list.forEach(function (n) { if (!n.isConnected) return; if (n.nodeType === 3) textNode(n); else el(n); }); });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
