import { Note, LyricLine } from '../types';

/**
 * 싱크 가사 타임스탬프를 기반으로 가사가 없는 전주(Intro), 간주(Interlude), 후주(Outro)의
 * 잔여 악기 잡음 노트를 스마트 필터링합니다.
 */
export function filterNotesByLyrics(notes: Note[], lyrics: LyricLine[]): Note[] {
  if (!lyrics || lyrics.length === 0 || !notes || notes.length === 0) {
    return notes;
  }

  const firstLyricTime = lyrics[0].time;
  const lastLyricTime = lyrics[lyrics.length - 1].time;

  const filtered = notes.filter((note) => {
    // 1. 첫 가사 시작 1.5초 전(전주)의 노트는 제외
    if (note.end < firstLyricTime - 1.5) {
      return false;
    }

    // 2. 마지막 가사 15초 이후(후주)의 노트는 제외 (엔딩 애드리브/롱톤 보존)
    if (note.start > lastLyricTime + 15.0) {
      return false;
    }

    // 3. 개별 가사 구간 매칭 확인
    // 긴 발라드 구절(8~15초)이나 롱톤이 잘리지 않도록 여유 있게 허용
    for (let i = 0; i < lyrics.length; i++) {
      const curTime = lyrics[i].time;
      const nextTime = i + 1 < lyrics.length ? lyrics[i + 1].time : curTime + 15.0;

      const validStart = curTime - 1.0;
      const validEnd = Math.min(nextTime + 0.15, curTime + 16.0);

      if (note.start <= validEnd && note.end >= validStart) {
        return true;
      }
    }

    // 가사 사이의 긴 쉼표/간주 구간에 고립된 노이즈 노트 제거
    return false;
  });

  // 가사 타임스탬프가 영상(예: 긴 MV 인트로, 라이브)과 어긋나 노트가 과도하게 사라진 경우 원본 유지
  if (notes.length >= 20 && filtered.length < notes.length * 0.25) {
    return notes;
  }

  return filtered;
}
