export type Language = 'ko' | 'ja';

export const translations = {
  ko: {
    // 헤더
    headerSubtitle: 'AI 노래방 엔진',
    
    // 랜딩 페이지
    titlePrefix: 'Tube',
    titleSuffix: 'Norebang',
    subtitle: '유튜브 링크만 넣으면 AI가 보컬을 지우고, 내 목소리의 음정을 실시간 채점해 줍니다!',
    urlPlaceholder: '유튜브 또는 유튜브 뮤직 링크를 입력하세요 (https://...)',
    startButton: '노래방 시작하기',
    sampleTitle: '빠른 테스트 추천곡',
    
    // 로딩
    loadingTitle: '곡 분석 및 준비 중...',
    
    // 보관함
    storageTitle: '내 노래방 보관함',
    storageCount: '곡',
    storageSub: '대기 시간 없이 즉시 실행됩니다 ⚡',
    storageEmpty: '아직 보관된 곡이 없습니다. 위에서 곡을 검색해 보세요!',
    storageLoading: '보관함 불러오는 중...',
    readyBadge: '준비완료',
    deleteConfirm: '이 곡의 보관된 음원과 분석 데이터를 삭제하시겠습니까?',

    // 대시보드
    scoreLabel: 'Score',
    comboLabel: 'COMBO',
    maxLabel: 'Max',
    readyLabel: 'READY',
    targetNote: '목표 음정',
    myVoice: '내 목소리',
    vocalOnly: '가사구간',
    allNotes: '전체노트',
    pitchLow: '♭ 낮음 (-100¢)',
    pitchHigh: '높음 (+100¢) ♯',
    
    // 튜너 상태 문구
    tunerStandby: '노래를 부르면 음정이 실시간 튜닝됩니다',
    tunerFree: '자유 멜로디 구간 🎶',
    tunerPerfect: '완벽한 음정! 🎯 PERFECT',
    tunerGreatHigh: '살짝 높음 ♯ GREAT',
    tunerGreatLow: '살짝 낮음 ♭ GREAT',
    tunerGoodHigh: '조금 높아요 ♯',
    tunerGoodLow: '조금 낮아요 ♭',
    tunerMissHigh: '음이 너무 높아요! ♯',
    tunerMissLow: '음이 너무 낮아요! ♭',
    centsHigh: '높음',
    centsLow: '낮음',
    centsHit: '적중',

    // 캔버스 가이드
    guideLower: '▼ 더 낮게!',
    guideHigher: '▲ 더 높게!',
    semitoneHigh: '음 높음 ♯',
    semitoneLow: '음 낮음 ♭',

    // 가사
    noLyrics: '가사 정보가 없습니다. 멜로디 바에 맞춰 자유롭게 불러보세요! 🎶',
    nextLyricsPrefix: '다음: ',

    // 결과 화면
    resultTitle: '🎉 노래 완료!',
    finalScoreLabel: 'Final Score',
    maxComboLabel: 'Max Combo',
    backToHome: '다른 곡 부르러 가기',
  },
  ja: {
    // ヘッダー
    headerSubtitle: 'AI カラオケエンジン',
    
    // ランディングページ
    titlePrefix: 'Tube',
    titleSuffix: 'カラオケ',
    subtitle: 'YouTubeリンクを入力するだけでAIがボーカルを除去し、マイクの音程をリアルタイムで採点します！',
    urlPlaceholder: 'YouTubeまたはYouTube MusicのURLを入力してください (https://...)',
    startButton: 'カラオケを始める',
    sampleTitle: 'おすすめテスト曲',
    
    // ローディング
    loadingTitle: '楽曲を分析・準備中...',
    
    // 保管庫
    storageTitle: 'マイカラオケ保管庫',
    storageCount: '曲',
    storageSub: '待ち時間なしですぐに再生できます ⚡',
    storageEmpty: 'まだ保管された曲がありません。上の入力欄から曲を検索してみてください！',
    storageLoading: '保管庫を読み込み中...',
    readyBadge: '準備完了',
    deleteConfirm: 'この曲の保管された音源と分析データを削除しますか？',

    // ダッシュボード
    scoreLabel: 'スコア',
    comboLabel: 'コンボ',
    maxLabel: '最大',
    readyLabel: '準備中',
    targetNote: '目標音程',
    myVoice: '自分の声',
    vocalOnly: '歌詞区間',
    allNotes: '全ノート',
    pitchLow: '♭ 低い (-100¢)',
    pitchHigh: '高い (+100¢) ♯',
    
    // チューナー状態案内
    tunerStandby: '歌うと音程がリアルタイムで表示されます',
    tunerFree: 'フリーメロディ区間 🎶',
    tunerPerfect: '完璧な音程！🎯 PERFECT',
    tunerGreatHigh: '少し高め ♯ GREAT',
    tunerGreatLow: '少し低め ♭ GREAT',
    tunerGoodHigh: '少し高いです ♯',
    tunerGoodLow: '少し低いです ♭',
    tunerMissHigh: '音が高すぎます！♯',
    tunerMissLow: '音が低すぎます！♭',
    centsHigh: '高い',
    centsLow: '低い',
    centsHit: '一致',

    // キャンバスガイド
    guideLower: '▼ 下げてください！',
    guideHigher: '▲ 上げてください！',
    semitoneHigh: '音高い ♯',
    semitoneLow: '音低い ♭',

    // 歌詞
    noLyrics: '歌詞情報がありません。メロディバーに合わせて自由に歌ってみてください！🎶',
    nextLyricsPrefix: '次: ',

    // 結果画面
    resultTitle: '🎉 終了！お疲れ様でした！',
    finalScoreLabel: '最終スコア',
    maxComboLabel: '最大コンボ',
    backToHome: '他の曲を歌う',
  },
};
