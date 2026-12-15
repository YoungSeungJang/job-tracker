import type { Posting } from './types'
import { addDays, createId, nowIso, toDateString } from './utils'

/**
 * 시연용 예시 공고. 회사와 내용은 모두 가상이며 isSample로 표시된다.
 * 날짜는 불러오는 날을 기준으로 계산해 항상 현실적인 간격을 유지한다.
 */
export function createSamplePostings(): Posting[] {
  const today = new Date()
  const day = (offset: number) => toDateString(addDays(today, offset))
  const stamp = nowIso()
  const id = createId

  return [
    {
      id: id(),
      company: '가온핀테크',
      role: '백엔드 개발자 (신입)',
      url: 'https://careers.example.com/gaon/backend',
      deadline: day(6),
      status: 'planned',
      stages: [{ id: id(), name: '서류 전형', date: '', result: 'pending' }],
      requirements: [
        {
          id: id(),
          kind: 'qualification',
          text: 'Java 또는 Kotlin 기반 서버 개발 경험',
          experience: '졸업 프로젝트에서 Kotlin과 Spring Boot로 예약 API 14개를 설계하고 구현',
        },
        {
          id: id(),
          kind: 'competency',
          text: '데이터를 바탕으로 문제를 개선한 경험',
          experience: '동아리 출석 앱 응답 지연을 로그로 분석해 평균 응답 시간을 1.8초에서 0.4초로 줄임',
        },
        {
          id: id(),
          kind: 'preferred',
          text: '결제 또는 정산 도메인 이해',
          experience: '',
        },
      ],
      expectedQuestions: [
        {
          id: id(),
          question: '응답 시간 개선 효과를 어떻게 측정했나요?',
          note: '개선 전후 2주간 p95 응답 시간 비교. 측정 도구와 표본 수를 함께 설명',
        },
        {
          id: id(),
          question: '트랜잭션 격리 수준을 선택한 기준은 무엇인가요?',
          note: '',
        },
      ],
      interviews: [],
      isSample: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: id(),
      company: '하늘길물류',
      role: '데이터 분석가',
      url: 'https://careers.example.com/haneulgil/data',
      deadline: day(-9),
      status: 'applied',
      stages: [
        { id: id(), name: '서류 전형', date: day(-6), result: 'passed' },
        { id: id(), name: '과제 전형', date: day(-2), result: 'passed' },
        { id: id(), name: '1차 면접', date: day(3), result: 'pending' },
      ],
      requirements: [
        {
          id: id(),
          kind: 'qualification',
          text: 'SQL로 복잡한 집계 쿼리를 작성할 수 있는 분',
          experience: '공공 데이터 프로젝트에서 배송 지연 데이터 31만 건을 윈도 함수로 집계',
        },
        {
          id: id(),
          kind: 'duty',
          text: '배차 효율 지표 설계와 대시보드 운영',
          experience: '',
        },
      ],
      expectedQuestions: [
        {
          id: id(),
          question: '과제에서 이상치를 어떻게 처리했는지 설명해 주세요.',
          note: 'IQR 기준과 도메인 기준을 비교해 선택한 이유',
        },
      ],
      interviews: [],
      isSample: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: id(),
      company: '모래알스튜디오',
      role: '프론트엔드 개발자',
      url: '',
      deadline: day(-23),
      status: 'closed',
      stages: [
        { id: id(), name: '서류 전형', date: day(-21), result: 'passed' },
        { id: id(), name: '1차 면접', date: day(-14), result: 'passed' },
        { id: id(), name: '2차 면접', date: day(-7), result: 'failed' },
      ],
      requirements: [
        {
          id: id(),
          kind: 'competency',
          text: '디자이너와 긴밀하게 협업한 경험',
          experience: '해커톤에서 디자이너 2명과 디자인 토큰을 함께 정의해 화면 9개를 구현',
        },
      ],
      expectedQuestions: [],
      interviews: [
        {
          id: id(),
          name: '1차 면접',
          date: day(-14),
          questions: [
            {
              id: id(),
              question: 'React에서 불필요한 렌더링을 찾고 줄인 경험이 있나요?',
              note: 'Profiler로 원인을 찾은 과정을 순서대로 답함',
            },
            { id: id(), question: '접근성을 고려해 구현한 컴포넌트를 소개해 주세요.', note: '' },
          ],
        },
        {
          id: id(),
          name: '2차 면접',
          date: day(-7),
          questions: [
            {
              id: id(),
              question: '팀과 의견이 달랐을 때 어떻게 결정했나요?',
              note: '결론보다 근거를 묻는 후속 질문이 많았음. 다음에는 데이터를 먼저 제시하기',
            },
          ],
        },
      ],
      isSample: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: id(),
      company: '다솜헬스케어',
      role: 'QA 엔지니어',
      url: 'https://careers.example.com/dasom/qa',
      deadline: day(17),
      status: 'planned',
      stages: [],
      requirements: [],
      expectedQuestions: [],
      interviews: [],
      isSample: true,
      createdAt: stamp,
      updatedAt: stamp,
    },
  ]
}
