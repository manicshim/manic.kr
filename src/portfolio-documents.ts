export const documents = [
  {
    title: '백엔드 경력',
    href: '#about',
    terms: ['경력', '소개', '백엔드', '심지훈', '개발자', '몇 년', 'career', 'backend'],
    text: '심지훈은 2006년부터 웹과 서버를 다뤄온 백엔드 개발자입니다. REST API와 데이터베이스를 설계하고 서비스의 구축, 배포, 운영을 담당해 왔습니다.',
  },
  {
    title: '인프라와 서비스 운영',
    href: '#about',
    terms: ['인프라', '서버', '클라우드', '배포', '운영', '컨테이너', '마이그레이션', 'infrastructure', 'cloud'],
    text: '공개 포트폴리오에는 클라우드 인프라, 컨테이너, 마이그레이션, 배포와 운영 경험이 소개되어 있습니다.',
  },
  {
    title: 'Travel Atlas',
    href: '#travel-atlas',
    terms: ['travel', 'atlas', 'trip', '여행', '지도', 'maps', '공개 범위'],
    text: 'Travel Atlas는 여행 사진을 장소와 시간별로 정리하는 개인 여행 일지입니다. 지도와 달력으로 기록을 탐색하고 공개 범위를 설정할 수 있습니다. React, NestJS, TypeScript, MySQL, Maps API를 사용했습니다.',
  },
  {
    title: 'Duty',
    href: '#duty-project',
    terms: ['duty', '근무', '교대', '간호사', '엑셀', 'excel', 'shift'],
    text: 'Duty는 간호사의 엑셀 근무표를 모바일에서 확인하는 3교대 일정 서비스입니다. 근무 유형을 색으로 구분해 월별 일정을 보여줍니다. React, NestJS, TypeScript, MySQL, Excel Parser를 사용했습니다.',
  },
  {
    title: '프로젝트 기술 스택',
    href: '#work',
    terms: ['기술 스택', '기술스택', '프로젝트별', '개발 언어', 'typescript', 'nestjs', 'react', 'mysql', 'stack'],
    text: 'Travel Atlas와 Duty의 공개 기술 스택에는 React, NestJS, TypeScript, MySQL이 공통으로 포함됩니다. Travel Atlas는 Maps API를, Duty는 Excel Parser를 사용합니다.',
  },
];

export function searchKeywords(question: string) {
  const normalized = question.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ');
  const words = new Set(normalized.match(/[a-z0-9]+/g));
  return documents
    .map((document) => ({
      document,
      score: document.terms.filter((term) =>
        /^[a-z]+$/.test(term) ? words.has(term) : normalized.includes(term),
      ).length,
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ document }) => document);
}

