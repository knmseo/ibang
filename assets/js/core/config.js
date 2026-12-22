/* 사이트 설정 한 곳: 주소 · 서버 · 광고 번호 · 저장 형식 버전. 모두 공개해도 되는 값만 (비밀 키는 Supabase 서버에만).
   브라우저: window.IB_CONFIG · 워커: self.IB_CONFIG · Node: require('./config.js') */
(function (root) {
  'use strict';
  const supabaseUrl = 'https://cbmilwqzeugfhniqnpxv.supabase.co';
  const C = Object.freeze({
    site: 'https://thisbang.com',
    productionHost: 'thisbang.com',
    /* 운영으로 치는 주소: thisbang.com, GitHub Pages(/ibang/) */
    isProduction: url => url.origin === 'https://thisbang.com' || (url.origin === 'https://knmseo.github.io' && url.pathname.startsWith('/ibang/')),
    supabaseUrl,
    functions: Object.freeze({
      certificateLinks: supabaseUrl + '/functions/v1/certificate-links',
      analysisStart: supabaseUrl + '/functions/v1/analysis-start'
    }),
    metricsPublicKey: 'sb_publishable_L0m8xwXgQtJLBHoh0ZaIig_qxRqtBaY',
    /* 광고(AdSense). 자동 광고는 AdSense에서 따로 관리 */
    adsenseClient: 'ca-pub-4991202420947732',
    statsCardUnits: Object.freeze(['4196230332', '5545659387']),
    bottomBannerUnit: '5552884899',
    /* 쿠팡 파트너스 다이나믹 배너. partners.coupang.com > 링크 생성 > 다이나믹 배너 코드의 id와 trackingCode(AF…)를 넣으면 켜짐. 비어 있으면 안 나옴
       cards: 'all' = 통계 카드 사이 광고를 모두 쿠팡으로(AdSense 승인 전) · 'alternate' = AdSense와 번갈아(승인 뒤). 맨 아래 배너는 늘 AdSense */
    coupang: Object.freeze({ id: '1070834', trackingCode: 'AF8094133', cards: 'all' }),
    measureStarts: true,
    /* 팀 대시보드용 기기 번호 · 광고 노출 보내기. Supabase에 20261222000100 마이그레이션과 새 analysis-start를 올린 뒤에 true
       (먼저 켜면 예전 함수가 받지 않아 분석 수가 안 셈) */
    measureDevices: true,
    /* 기기에 저장한 분석 결과의 형식. 바꾸면 예전 결과는 다시 올려야 함 */
    snapshotVersion: 58
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = C; else root.IB_CONFIG = C;
})(typeof self !== 'undefined' ? self : globalThis);
