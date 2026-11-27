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

  return notes.filter((note) => {
    // 1. 첫 가사 시작 1.2초 전(전주)의 노트는 완전히 제외
    if (note.end < firstLyricTime - 1.2) {
      return false;
    }

    // 2. 마지막 가사 5.5초 이후(후주)의 노트는 완전히 제외
    if (note.start > lastLyricTime + 5.5) {
      return false;
    }

    // 3. 개별 가사 구간 매칭 확인 (가사 사이 간주 컷오프)
    for (let i = 0; i < lyrics.length; i++) {
      const curTime = lyrics[i].time;
      const nextTime = i + 1 < lyrics.length ? lyrics[i + 1].time : curTime + 6.0;

      // 가사 시작 0.8초 전부터 ~ 다음 가사 직전 또는 최대 5초까지를 유효 가사 구간으로 인정
      const validStart = curTime - 0.8;
      const validEnd = Math.min(nextTime - 0.5, curTime + 5.2);

      if (note.start <= validEnd && note.end >= validStart) {
        return true;
      }
    }

    // 가사 사이의 긴 쉼표/간주 구간에 고립된 노이즈 노트 제거
    return false;
  });
}
