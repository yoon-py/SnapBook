import type { Book, BookTheme, Idea, ReaderPage } from "./types";

interface IdeaSeed {
  slug: string;
  order: number;
  title: string;
  durationMin: number;
  thumbnail: string;
  hook: string;
  example: string;
  imageTitle: string;
  imageBody: string;
  recapBullets: string[];
  practiceTitle: string;
  practiceBody: string;
  question: string;
  choices: [string, string];
  correctChoice: number;
  explanation: string;
  completionTitle: string;
  completionBody: string;
}

function buildFollowupQuestion(seed: IdeaSeed) {
  return {
    question: `이 아이디어를 오늘 바로 적용하는 가장 좋은 행동은 무엇일까요?`,
    choices: [
      seed.practiceTitle,
      `${seed.title}를 이해했다고 느끼는 데서 멈춘다`
    ] as [string, string],
    correctChoice: 0,
    explanation:
      `${seed.title}의 핵심은 이해에서 끝나는 것이 아니라, ` +
      `${seed.practiceTitle}처럼 작게 행동을 바꾸는 데 있습니다.`
  };
}

function buildIdea(seed: IdeaSeed): Idea {
  const followup = buildFollowupQuestion(seed);
  const pages: ReaderPage[] = [
    {
      id: `${seed.slug}-hook`,
      type: "story",
      kicker: `#${seed.order}`,
      title: seed.title,
      body: seed.hook,
      ctaLabel: "계속 읽기"
    },
    {
      id: `${seed.slug}-example`,
      type: "story",
      kicker: "장면 전환",
      title: "이럴 때 더 자주 흔들립니다",
      body: seed.example,
      ctaLabel: "다음 장면"
    },
    {
      id: `${seed.slug}-scene`,
      type: "storyWithImage",
      kicker: "한 장면으로 정리",
      title: seed.imageTitle,
      body: seed.imageBody,
      image: seed.thumbnail,
      ctaLabel: "핵심 정리"
    },
    {
      id: `${seed.slug}-recap`,
      type: "recap",
      title: `${seed.title} 핵심만 빠르게`,
      bullets: seed.recapBullets,
      ctaLabel: "퀴즈 시작"
    },
    {
      id: `${seed.slug}-practice`,
      type: "storyWithImage",
      kicker: "실전 적용",
      title: seed.practiceTitle,
      body: seed.practiceBody,
      image: `${seed.thumbnail}-practice`,
      ctaLabel: "첫 문제 풀기"
    },
    {
      id: `${seed.slug}-quiz-1`,
      type: "quizQuestion",
      title: `${seed.title} 점검`,
      question: seed.question,
      choices: seed.choices,
      correctChoice: seed.correctChoice,
      ctaLabel: "정답 확인"
    },
    {
      id: `${seed.slug}-feedback-1`,
      type: "quizFeedback",
      title: "왜 이 답이 맞을까요?",
      explanation: seed.explanation,
      ctaLabel: "다음 문제"
    },
    {
      id: `${seed.slug}-quiz-2`,
      type: "quizQuestion",
      title: `${seed.title} 적용`,
      question: followup.question,
      choices: followup.choices,
      correctChoice: followup.correctChoice,
      ctaLabel: "해설 보기"
    },
    {
      id: `${seed.slug}-feedback-2`,
      type: "quizFeedback",
      title: "실천 기준으로 다시 보기",
      explanation: followup.explanation,
      ctaLabel: "완료 화면"
    },
    {
      id: `${seed.slug}-complete`,
      type: "completion",
      kicker: "완료",
      title: seed.completionTitle,
      body: seed.completionBody,
      ctaLabel: "다음 아이디어 보기"
    }
  ];

  return {
    id: `idea-${seed.slug}`,
    slug: seed.slug,
    order: seed.order,
    title: seed.title,
    durationMin: seed.durationMin,
    thumbnail: seed.thumbnail,
    pages
  };
}

function buildBook(input: {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  author: string;
  category: string;
  coverImage: string;
  theme: BookTheme;
  description: string;
  ideas: IdeaSeed[];
}): Book {
  return {
    ...input,
    ideas: input.ideas.map(buildIdea)
  };
}

const clarityTheme: BookTheme = {
  shell: "#ffffff",
  surface: "#f8f6f1",
  accent: "#ba7a03",
  accentStrong: "#4a0d00",
  glow: "#ffe7ad",
  ink: "#321006"
};

const habitsTheme: BookTheme = {
  shell: "#ffffff",
  surface: "#f4f8f2",
  accent: "#2f7d32",
  accentStrong: "#163b18",
  glow: "#d6f4b8",
  ink: "#133118"
};

const essentialismTheme: BookTheme = {
  shell: "#ffffff",
  surface: "#f4f7fb",
  accent: "#2f5da6",
  accentStrong: "#0d2044",
  glow: "#cfe0ff",
  ink: "#10243d"
};

export const books: Book[] = [
  buildBook({
    id: "book-thinking-clearly",
    slug: "thinking-clearly",
    title: "생각은 어떻게 오류를 만드는가",
    subtitle: "판단을 흐리는 심리 편향을 짧고 선명하게 익히는 책",
    author: "롤프 도벨리",
    category: "심리",
    coverImage: "thinking-clearly-cover",
    theme: clarityTheme,
    description:
      "한국 사용자가 바로 적용할 수 있도록, 심리 편향을 짧은 이야기와 질문으로 다시 풀었습니다. 한 아이디어를 4~5분 안에 읽고 바로 점검하는 구조입니다.",
    ideas: [
      {
        slug: "survivorship-bias",
        order: 1,
        title: "생존자 편향",
        durationMin: 5,
        thumbnail: "sunrise-archive",
        hook:
          "성공한 창업자 인터뷰만 보다 보면, 마치 특정 행동이 성공을 보장하는 공식처럼 보입니다. 하지만 실패한 사례는 보이지 않기 때문에 그림이 심하게 왜곡됩니다.",
        example:
          "유튜브에서는 명문대 자퇴 후 성공한 사람 이야기가 크게 퍼지지만, 같은 선택 뒤에 조용히 무너진 수많은 사람은 화면에 잡히지 않습니다. 눈에 띄는 사례만 보면 위험한 결론에 도달하기 쉽습니다.",
        imageTitle: "보이는 데이터만으로는 결론을 내릴 수 없습니다",
        imageBody:
          "우리가 보는 것은 살아남은 사례의 하이라이트입니다. 보이지 않는 실패 집단까지 함께 떠올릴 때만 판단이 균형을 찾습니다.",
        recapBullets: [
          "눈에 띄는 성공 사례는 전체 표본이 아니다.",
          "실패한 집단이 사라지면 원인 추론이 크게 흔들린다.",
          "조언을 들을 때는 보이지 않는 반대 사례를 먼저 찾는다."
        ],
        practiceTitle: "보이지 않는 사람을 먼저 떠올리기",
        practiceBody:
          "무언가를 부러워하거나 따라 하고 싶어질 때, 그 전략으로 실패한 집단이 얼마나 되는지 먼저 적어보세요. 판단 속도가 느려지는 대신 정확도가 올라갑니다.",
        question:
          "성공한 식당만 보고 외식업이 쉬워 보일 때, 무엇을 가장 먼저 확인해야 할까요?",
        choices: [
          "이미 문을 닫아 더 이상 눈에 띄지 않는 실패한 식당들",
          "유명한 식당 사장의 특별한 레시피"
        ],
        correctChoice: 0,
        explanation:
          "정답은 보이지 않는 실패 사례입니다. 생존자 편향은 살아남은 사례만 크게 보이게 만들고, 그 전략이 성공 요인이라고 착각하게 만듭니다.",
        completionTitle: "첫 번째 편향을 통과했습니다",
        completionBody:
          "이제 성공 사례를 볼 때 자동으로 반대 표본을 떠올릴 수 있게 됩니다. 다음 아이디어는 확증 편향입니다."
      },
      {
        slug: "confirmation-bias",
        order: 2,
        title: "확증 편향",
        durationMin: 4,
        thumbnail: "mirror-note",
        hook:
          "우리는 이미 믿고 있는 생각을 더 쉽게 받아들이고, 거슬리는 정보는 무의식적으로 약하게 취급합니다. 그래서 정보가 많아질수록 오히려 확신만 더 세질 수 있습니다.",
        example:
          "주식에 대해 강한 의견이 생기면, 그 종목의 장점만 정리한 글은 오래 읽고 비판 글은 대충 넘기게 됩니다. 검색 기록은 쌓이지만 판단은 처음보다 더 편향됩니다.",
        imageTitle: "정보 수집이 아니라 선택적 수집이 문제입니다",
        imageBody:
          "확증 편향은 같은 사실도 다르게 읽게 만듭니다. 그래서 자료를 많이 본다는 사실만으로는 균형 잡힌 판단을 보장할 수 없습니다.",
        recapBullets: [
          "믿는 방향의 증거는 크게 보이고 반대 증거는 작게 보인다.",
          "정보가 많을수록 편향이 강화될 수 있다.",
          "일부러 반대 주장을 찾는 습관이 균형을 만든다."
        ],
        practiceTitle: "내 주장에 반대하는 근거를 수집하기",
        practiceBody:
          "오늘 확신하는 의견 하나를 고르고, 그 의견이 틀렸을 수 있는 이유 세 가지를 적어보세요. 생각보다 설계가 허술한 부분이 빨리 드러납니다.",
        question:
          "내 생각이 맞는지 검토하고 싶을 때 가장 좋은 첫 행동은 무엇일까요?",
        choices: [
          "내 의견을 더 설득력 있게 지지하는 자료를 한 번 더 찾는다",
          "내 의견을 무너뜨릴 수 있는 반례와 반대 주장을 의도적으로 찾는다"
        ],
        correctChoice: 1,
        explanation:
          "정답은 반례를 찾는 것입니다. 확증 편향은 기본적으로 지지 자료를 더 편하게 모으게 만들기 때문에, 균형을 잡으려면 의도적으로 반대편으로 이동해야 합니다.",
        completionTitle: "확신보다 검증이 먼저입니다",
        completionBody:
          "다음부터는 자료를 많이 봤다는 사실보다, 어떤 자료를 일부러 찾았는지를 떠올리게 됩니다."
      },
      {
        slug: "sunk-cost-fallacy",
        order: 3,
        title: "매몰비용 오류",
        durationMin: 4,
        thumbnail: "anchor-ledger",
        hook:
          "이미 들인 시간과 돈이 아깝다는 이유로, 더 나쁜 선택을 계속 이어가는 경우가 많습니다. 과거 비용은 돌아오지 않지만 우리는 자꾸 미래 결정의 기준으로 끌어옵니다.",
        example:
          "재미없는 강의를 이미 결제했다는 이유로 억지로 끝까지 듣고, 정작 더 좋은 기회는 놓치는 식입니다. 과거 비용을 회수하려다 현재 선택까지 망칩니다.",
        imageTitle: "이미 잃은 비용은 미래의 이유가 아닙니다",
        imageBody:
          "매몰비용 오류는 손실을 인정하기 싫은 마음에서 시작됩니다. 하지만 지금 기준에서 더 좋은 선택이 있다면 과거 지출과 분리해서 판단해야 합니다.",
        recapBullets: [
          "이미 쓴 돈과 시간은 회수 기준이 될 수 없다.",
          "지금 다시 선택한다면 무엇을 고를지 묻는다.",
          "손실 인정의 불편함이 더 큰 손실을 만든다."
        ],
        practiceTitle: "지금 처음 결정한다면?",
        practiceBody:
          "계속 붙잡고 있는 일 하나를 떠올리고, 지금 처음 시작하는 상황이어도 같은 선택을 할지 스스로 물어보세요. 답이 아니면 접을 타이밍입니다.",
        question:
          "더 이상 맞지 않는 프로젝트를 계속 붙잡는 가장 흔한 이유는 무엇일까요?",
        choices: [
          "이미 투자한 시간과 비용이 아깝게 느껴지기 때문",
          "프로젝트의 현재 기대 가치가 계속 높아지고 있기 때문"
        ],
        correctChoice: 0,
        explanation:
          "정답은 이미 들어간 비용 때문입니다. 매몰비용 오류의 핵심은 과거에 쓴 자원을 미래 의사결정의 근거로 착각하는 데 있습니다.",
        completionTitle: "접어야 할 것을 보는 눈이 생겼습니다",
        completionBody:
          "손실을 인정하는 순간이 오히려 손실을 멈추는 순간일 수 있습니다. 다음 아이디어는 가용성 편향입니다."
      },
      {
        slug: "availability-bias",
        order: 4,
        title: "가용성 편향",
        durationMin: 5,
        thumbnail: "signal-radar",
        hook:
          "쉽게 떠오르는 정보는 실제보다 더 흔하고 중요한 것처럼 느껴집니다. 기억 속 접근성이 판단 기준을 대신하는 순간, 현실 확률은 크게 왜곡됩니다.",
        example:
          "뉴스에서 항공 사고를 반복해서 보면 비행기가 지나치게 위험하게 느껴질 수 있습니다. 하지만 실제 위험도는 자동차 이동보다 낮을 수 있습니다.",
        imageTitle: "기억의 선명함과 실제 확률은 다릅니다",
        imageBody:
          "머릿속에서 바로 떠오른다는 사실은 그 사건이 인상적이었다는 뜻이지, 반드시 더 자주 일어난다는 뜻은 아닙니다.",
        recapBullets: [
          "선명하게 기억나는 사건은 실제보다 커 보인다.",
          "반복 노출은 위험도 체감을 부풀린다.",
          "확률은 기억보다 숫자로 확인하는 습관이 필요하다."
        ],
        practiceTitle: "떠오름 대신 수치를 찾기",
        practiceBody:
          "막연히 불안한 결정이 생기면, 뉴스 장면이 아니라 실제 통계 한 줄을 먼저 확인해 보세요. 감정 온도가 빠르게 내려갑니다.",
        question:
          "최근 사고 뉴스를 많이 봐서 특정 이동 수단이 유독 위험하게 느껴질 때, 가장 좋은 대응은 무엇일까요?",
        choices: [
          "내가 떠올리기 쉬운 장면을 믿고 피한다",
          "실제 발생 빈도와 비교 통계를 확인한다"
        ],
        correctChoice: 1,
        explanation:
          "정답은 실제 통계를 확인하는 것입니다. 가용성 편향은 기억의 선명함을 확률처럼 느끼게 만들기 때문에, 숫자 검증이 반드시 필요합니다.",
        completionTitle: "기억과 확률을 분리했습니다",
        completionBody:
          "다음에는 선명한 뉴스 장면이 아니라 실제 빈도를 먼저 보게 될 것입니다."
      },
      {
        slug: "halo-effect",
        order: 5,
        title: "후광 효과",
        durationMin: 4,
        thumbnail: "halo-stage",
        hook:
          "한 가지 강한 장점이 보이면 다른 영역까지 자동으로 높게 평가하게 됩니다. 그래서 외모, 학력, 말솜씨 같은 한 요소가 전체 판단을 덮어버리곤 합니다.",
        example:
          "발표를 매끄럽게 잘하는 사람을 보면 내용 검증이 느슨해지고, 반대로 첫인상이 어수선하면 좋은 아이디어도 과소평가되기 쉽습니다.",
        imageTitle: "강한 첫인상이 전체 평가를 덮습니다",
        imageBody:
          "후광 효과는 평가 비용을 줄여주지만, 동시에 정교한 판단을 무너뜨립니다. 영역별 기준을 분리할수록 오류가 줄어듭니다.",
        recapBullets: [
          "하나의 장점이 전체 능력으로 과장된다.",
          "첫인상이 평가 항목을 덮기 쉽다.",
          "영역별 체크리스트가 후광을 약하게 만든다."
        ],
        practiceTitle: "항목별로 따로 점수 매기기",
        practiceBody:
          "사람이나 서비스를 평가할 때는 호감도 대신 기준을 3개로 나눠 점수화해 보세요. 전체 느낌이 세부 판단을 덮는 현상이 줄어듭니다.",
        question:
          "말을 잘하는 지원자를 인터뷰할 때 가장 조심해야 할 것은 무엇일까요?",
        choices: [
          "커뮤니케이션 능력과 실제 직무 역량을 분리해서 평가하는 것",
          "좋은 첫인상을 받았으니 전체 역량도 높다고 보는 것"
        ],
        correctChoice: 0,
        explanation:
          "정답은 항목 분리 평가입니다. 후광 효과는 좋은 첫인상 하나가 실력, 성실성, 전문성까지 자동 확장되게 만듭니다.",
        completionTitle: "좋아 보이는 것과 잘하는 것을 구분했습니다",
        completionBody:
          "다음 사람을 볼 때는 전체 느낌보다 항목별 근거를 먼저 떠올리게 됩니다."
      },
      {
        slug: "authority-bias",
        order: 6,
        title: "권위 편향",
        durationMin: 4,
        thumbnail: "tower-voice",
        hook:
          "권위 있는 사람의 말은 근거가 약해도 더 설득력 있게 느껴집니다. 직함, 나이, 경력, 유명세가 내용 검증을 대신하는 순간 판단이 느슨해집니다.",
        example:
          "유명 전문가가 말한 투자 조언이라도, 자신의 상황과 가정이 다르면 그대로 따르는 순간 위험해집니다. 권위는 힌트일 뿐 답은 아닙니다.",
        imageTitle: "권위는 판단의 출발점일 뿐 도착점이 아닙니다",
        imageBody:
          "누가 말했는지보다 무엇을 근거로 말했는지를 봐야 합니다. 특히 내 상황에 그대로 들어맞는지 따로 검토해야 합니다.",
        recapBullets: [
          "직함과 유명세는 내용 검증을 쉽게 생략하게 만든다.",
          "권위 있는 조언도 전제 조건을 확인해야 한다.",
          "누가 아니라 무엇을 근거로 판단한다."
        ],
        practiceTitle: "전문가 조언의 조건 읽기",
        practiceBody:
          "오늘 본 조언 하나를 골라, 그 조언이 유효한 전제 조건을 세 가지로 적어보세요. 내 상황과 맞지 않으면 적용 강도를 줄여야 합니다.",
        question:
          "유명한 사람이 추천한 생산성 루틴을 그대로 따라 하기 전에 무엇을 봐야 할까요?",
        choices: [
          "그 루틴이 효과를 내는 조건과 내 상황의 차이",
          "그 사람이 얼마나 유명한지"
        ],
        correctChoice: 0,
        explanation:
          "정답은 전제 조건입니다. 권위 편향은 말한 사람의 무게감이 내용 검증을 대체하게 만들기 때문에, 조건 점검이 반드시 필요합니다.",
        completionTitle: "권위와 근거를 분리해 냈습니다",
        completionBody:
          "이제부터는 직함보다 조건과 증거를 더 오래 보게 됩니다. 다음은 결과 편향입니다."
      },
      {
        slug: "outcome-bias",
        order: 7,
        title: "결과 편향",
        durationMin: 4,
        thumbnail: "compass-trail",
        hook:
          "좋은 결과가 나오면 과정도 좋았다고, 나쁜 결과가 나오면 과정도 나빴다고 쉽게 결론 내립니다. 하지만 많은 의사결정은 운의 영향을 크게 받습니다.",
        example:
          "위험한 투자를 했는데 우연히 수익이 나면 실력이라고 착각하기 쉽습니다. 반대로 좋은 원칙을 지켰는데 손실이 나면 원칙 자체를 버리게 되기도 합니다.",
        imageTitle: "결과만 보면 과정을 잘못 배웁니다",
        imageBody:
          "좋은 결과와 좋은 의사결정은 같은 말이 아닙니다. 과정의 질은 당시 가진 정보와 원칙으로 따로 평가해야 합니다.",
        recapBullets: [
          "결과와 의사결정 품질은 분리해서 본다.",
          "운이 큰 게임일수록 과정 평가가 중요하다.",
          "당시 가진 정보 기준으로 판단을 복기한다."
        ],
        practiceTitle: "과정 회고 노트 만들기",
        practiceBody:
          "결과가 나오기 전에 선택 이유를 한 줄 메모해 두세요. 나중에 결과와 분리해서 과정을 복기하기 훨씬 쉬워집니다.",
        question:
          "좋은 결과가 나왔다고 해서 그 결정이 항상 좋은 결정인 것은 아닌 이유는 무엇일까요?",
        choices: [
          "결과에는 운이 섞일 수 있기 때문",
          "좋은 결과는 항상 반복 가능하지 않기 때문"
        ],
        correctChoice: 0,
        explanation:
          "정답은 운의 영향입니다. 결과 편향은 outcome 자체가 process 품질을 증명한다고 믿게 만들지만, 실제로는 운과 환경 변수도 크게 작동합니다.",
        completionTitle: "결과보다 과정을 보기 시작했습니다",
        completionBody:
          "다음 선택부터는 성패보다 과정 기록을 더 믿게 될 것입니다."
      },
      {
        slug: "dunning-kruger-effect",
        order: 8,
        title: "더닝 크루거 효과",
        durationMin: 5,
        thumbnail: "mountain-lantern",
        hook:
          "초보일수록 자신이 놓친 것을 보기 어렵기 때문에 오히려 과신하기 쉽습니다. 반대로 숙련자는 복잡함을 알기 때문에 자신의 판단을 더 조심스럽게 다룹니다.",
        example:
          "새로운 분야를 조금 공부했을 때는 금방 전문가가 된 듯한 기분이 들지만, 실제 현업 사례를 접할수록 모르는 영역이 급격히 늘어납니다.",
        imageTitle: "모른다는 사실을 모르는 상태가 가장 위험합니다",
        imageBody:
          "자신감의 크기보다 피드백 구조가 더 중요합니다. 초반일수록 외부 검토와 기준표가 반드시 필요합니다.",
        recapBullets: [
          "초보는 부족함을 스스로 감지하기 어렵다.",
          "배움이 깊어질수록 판단은 더 신중해진다.",
          "피드백과 검증 장치가 과신을 줄인다."
        ],
        practiceTitle: "검증 없는 확신을 줄이기",
        practiceBody:
          "새로 익히는 분야가 있다면, 결과물을 혼자 평가하지 말고 기준표나 피드백 상대를 붙이세요. 자신감과 실력이 어긋나는 구간을 빨리 통과할 수 있습니다.",
        question:
          "새로운 분야를 막 배우기 시작했을 때 가장 필요한 것은 무엇일까요?",
        choices: [
          "확신을 더 키워 줄 응원",
          "외부 피드백과 명확한 평가 기준"
        ],
        correctChoice: 1,
        explanation:
          "정답은 외부 피드백입니다. 더닝 크루거 효과에서는 스스로 부족함을 감지하기 어렵기 때문에, 바깥 기준이 과신을 교정해 줍니다.",
        completionTitle: "대표 책을 완독했습니다",
        completionBody:
          "이제 심리 편향 8개를 한 바퀴 돌았습니다. 다음 책에서는 습관 설계를 숏폼으로 이어 읽을 수 있습니다."
      }
    ]
  }),
  buildBook({
    id: "book-atomic-habits",
    slug: "atomic-habits",
    title: "아주 작은 습관의 힘",
    subtitle: "작은 행동 설계를 반복 가능한 시스템으로 만드는 책",
    author: "제임스 클리어",
    category: "생산성",
    coverImage: "atomic-habits-cover",
    theme: habitsTheme,
    description:
      "거대한 목표 대신 반복 가능한 설계에 집중합니다. 한국 사용자의 일상 루틴에 맞게 습관 시작점, 마찰 제거, 정체성 설계를 짧은 장면으로 요약했습니다.",
    ideas: [
      {
        slug: "identity-first",
        order: 1,
        title: "정체성 기반 습관",
        durationMin: 4,
        thumbnail: "seed-loop",
        hook:
          "습관은 의지보다 자기 인식과 더 깊게 연결됩니다. 그래서 목표를 세우는 것보다 어떤 사람이 되고 싶은지 먼저 정리하는 편이 유지력이 높습니다.",
        example:
          "책을 많이 읽고 싶다고 말하는 대신, 나는 매일 읽는 사람이라고 정의하면 행동 기준이 달라집니다. 선택 순간마다 정체성이 기준이 됩니다.",
        imageTitle: "행동은 정체성을 강화하거나 무너뜨립니다",
        imageBody:
          "작은 행동 하나가 '나는 이런 사람이다'라는 신호가 됩니다. 반복은 결국 자기 인식을 바꾸고, 그 자기 인식이 다시 행동을 고정합니다.",
        recapBullets: [
          "목표보다 어떤 사람이 될지 먼저 정한다.",
          "작은 행동이 정체성의 증거가 된다.",
          "매일의 반복이 자기 인식을 고정한다."
        ],
        practiceTitle: "나는 어떤 사람인가로 시작하기",
        practiceBody:
          "새 습관을 만들고 싶다면 행동 계획 앞에 '나는 어떤 사람인가' 문장을 먼저 적어보세요. 루틴이 더 단단해집니다.",
        question:
          "습관을 오래 유지하고 싶을 때 더 강한 기준은 무엇일까요?",
        choices: [
          "이번 달 안에 결과를 내겠다는 목표",
          "나는 이런 행동을 하는 사람이라는 정체성"
        ],
        correctChoice: 1,
        explanation:
          "정답은 정체성입니다. 목표는 끝나면 힘이 약해지지만, 정체성은 반복되는 선택의 기준으로 오래 작동합니다.",
        completionTitle: "습관의 출발점을 바꿨습니다",
        completionBody:
          "다음 아이디어에서는 좋은 습관의 시작 장면을 더 쉽게 만드는 단서를 다룹니다."
      },
      {
        slug: "make-it-obvious",
        order: 2,
        title: "좋은 단서는 눈에 띄게",
        durationMin: 4,
        thumbnail: "window-tag",
        hook:
          "좋은 습관은 의지로 시작되지 않고 환경 단서로 시작되는 경우가 많습니다. 그래서 해야 할 행동을 눈에 띄게 만들어야 실행률이 올라갑니다.",
        example:
          "책을 읽고 싶다면 책을 가방 깊숙이 넣어두는 대신 식탁 한가운데 올려두는 편이 훨씬 잘 작동합니다.",
        imageTitle: "보여야 실행됩니다",
        imageBody:
          "환경은 조용히 행동을 밀어줍니다. 습관이 안 붙는다면 의지가 아니라 단서 배치를 먼저 바꾸는 편이 빠릅니다.",
        recapBullets: [
          "단서가 잘 보일수록 실행률이 오른다.",
          "환경 설계가 의지 소모를 줄인다.",
          "좋은 습관은 시야 안으로 끌어온다."
        ],
        practiceTitle: "시야 안에 배치하기",
        practiceBody:
          "오늘 꼭 하고 싶은 행동 하나를 고르고, 그 행동의 시작 물건을 눈에 띄는 자리에 두세요.",
        question:
          "습관을 더 자주 실행하려면 무엇을 먼저 바꾸는 편이 효과적일까요?",
        choices: [
          "환경 속 단서의 위치",
          "자책의 강도"
        ],
        correctChoice: 0,
        explanation:
          "정답은 환경 속 단서입니다. 보이는 것이 행동을 부르고, 보이지 않는 것은 쉽게 잊힙니다.",
        completionTitle: "시작 장면을 설계했습니다",
        completionBody:
          "다음 아이디어에서는 좋은 습관의 마찰을 낮추는 방법을 살펴봅니다."
      },
      {
        slug: "reduce-friction",
        order: 3,
        title: "좋은 습관의 마찰 줄이기",
        durationMin: 4,
        thumbnail: "river-step",
        hook:
          "해야 할 일이 복잡할수록 시작이 늦어집니다. 따라서 좋은 습관은 더 쉽게, 나쁜 습관은 더 귀찮게 만드는 방향으로 환경을 조정해야 합니다.",
        example:
          "운동복을 전날 미리 꺼내 두고, 앱은 첫 화면에 두면 시작 장벽이 낮아집니다. 반대로 SNS는 로그아웃해 두면 충동 사용이 줄어듭니다.",
        imageTitle: "쉬운 쪽으로 몸이 먼저 움직입니다",
        imageBody:
          "사람은 게으르기보다 효율적입니다. 그래서 마찰을 줄인 행동이 반복되고, 마찰이 큰 행동은 좋은 의도에도 밀립니다.",
        recapBullets: [
          "시작 단계가 적을수록 반복되기 쉽다.",
          "좋은 습관은 쉽게, 나쁜 습관은 귀찮게 만든다.",
          "의지보다 마찰 설계가 재현성이 높다."
        ],
        practiceTitle: "시작 단계를 하나 없애기",
        practiceBody:
          "반복하고 싶은 행동에서 준비 단계 하나만 제거해 보세요. 진입 장벽이 낮아지면 빈도가 바로 달라집니다.",
        question:
          "운동 루틴을 더 자주 하려면 어떤 설계가 더 효과적일까요?",
        choices: [
          "운동복과 매트를 미리 꺼내 두기",
          "운동 의지를 매일 다짐하기"
        ],
        correctChoice: 0,
        explanation:
          "정답은 마찰 제거입니다. 반복은 감정보다 설계의 영향을 더 크게 받기 때문에, 시작 단계를 줄이는 쪽이 훨씬 안정적입니다.",
        completionTitle: "반복을 가볍게 만들었습니다",
        completionBody:
          "이제 습관을 실패한 의지가 아니라 설계 문제로 보기 시작하게 됩니다."
      },
      {
        slug: "track-the-vote",
        order: 4,
        title: "한 번의 행동은 한 표입니다",
        durationMin: 4,
        thumbnail: "ledger-check",
        hook:
          "습관은 완벽함으로 유지되지 않고, 반복된 작은 투표로 굳어집니다. 그래서 하루의 실수보다 장기적인 누적을 보는 태도가 중요합니다.",
        example:
          "하루 운동을 놓쳤다고 해서 나는 원래 못 하는 사람이라고 결론 내리면 루틴이 끊깁니다. 반면 다음 표를 다시 던지면 정체성은 유지됩니다.",
        imageTitle: "완벽함보다 누적된 방향이 중요합니다",
        imageBody:
          "한 번 빠진 날보다 다음 행동이 더 중요합니다. 좋은 습관은 연속성의 감각에서 만들어집니다.",
        recapBullets: [
          "하루 실수보다 누적 방향이 중요하다.",
          "한 번의 행동은 정체성에 한 표를 던진다.",
          "끊겼을 때 빠르게 복귀하는 것이 핵심이다."
        ],
        practiceTitle: "다음 표를 바로 던지기",
        practiceBody:
          "루틴을 놓친 날이 생기면 자책 대신 바로 다음 행동 하나를 정하세요. 끊김보다 복귀 속도가 더 중요합니다.",
        question:
          "습관이 하루 끊겼을 때 가장 좋은 태도는 무엇일까요?",
        choices: [
          "완벽하지 못했으니 처음부터 다시 계획한다",
          "다음 행동으로 빠르게 복귀해 누적 방향을 유지한다"
        ],
        correctChoice: 1,
        explanation:
          "정답은 빠른 복귀입니다. 습관은 단일 행동이 아니라 누적된 표의 방향으로 굳어지기 때문입니다.",
        completionTitle: "습관 책의 핵심을 잡았습니다",
        completionBody:
          "다른 책에서도 같은 방식으로 짧은 아이디어를 이어 읽을 수 있습니다."
      }
    ]
  }),
  buildBook({
    id: "book-essentialism",
    slug: "essentialism",
    title: "에센셜리즘",
    subtitle: "정말 중요한 것에만 자원을 집중하는 선택의 기술",
    author: "그렉 맥커운",
    category: "커리어",
    coverImage: "essentialism-cover",
    theme: essentialismTheme,
    description:
      "모든 일을 잘하려는 압박 속에서, 무엇을 덜어내야 더 선명해지는지 보여줍니다. 선택, 경계, 우선순위를 숏폼 읽기 흐름으로 재해석했습니다.",
    ideas: [
      {
        slug: "trade-offs",
        order: 1,
        title: "모든 선택에는 대가가 있다",
        durationMin: 4,
        thumbnail: "compass-split",
        hook:
          "무엇이든 다 할 수 있다고 믿는 순간, 실제로는 중요한 것까지 희석됩니다. 에센셜리즘은 모든 선택이 다른 선택을 밀어낸다는 사실을 먼저 인정합니다.",
        example:
          "회의를 늘리면 집중 시간은 줄어들고, 부탁을 다 들어주면 핵심 작업은 계속 뒤로 밀립니다. 선택의 대가를 무시하면 우선순위는 붕괴합니다.",
        imageTitle: "덜 하는 것이 곧 집중입니다",
        imageBody:
          "무언가를 선택한다는 것은 다른 가능성을 내려놓는다는 뜻입니다. 이 불편한 사실을 받아들일 때 일정과 에너지가 선명해집니다.",
        recapBullets: [
          "모든 것을 다 하려는 태도는 집중을 무너뜨린다.",
          "무언가를 고르면 다른 무언가는 내려놔야 한다.",
          "선택의 대가를 인정할수록 우선순위가 선명해진다."
        ],
        practiceTitle: "이번 주에 포기할 것 적기",
        practiceBody:
          "더 중요한 일을 위해 이번 주에 하지 않을 일 하나를 먼저 적어보세요. 에센셜리즘은 추가보다 제거에서 시작됩니다.",
        question:
          "진짜 우선순위를 지키려면 어떤 태도가 먼저 필요할까요?",
        choices: [
          "모든 요청을 일단 수용해 두는 것",
          "어떤 선택에는 반드시 포기가 따른다는 점을 인정하는 것"
        ],
        correctChoice: 1,
        explanation:
          "정답은 포기의 인정입니다. 트레이드오프를 인정하지 않으면 모든 일이 동시에 중요해지고, 결국 핵심은 사라집니다.",
        completionTitle: "덜 해야 더 또렷해집니다",
        completionBody:
          "다음 아이디어에서는 거절과 경계를 어떻게 실전에서 다룰지 이어집니다."
      },
      {
        slug: "boundaries",
        order: 2,
        title: "경계가 선택을 지켜준다",
        durationMin: 4,
        thumbnail: "gate-line",
        hook:
          "우선순위는 마음속 결심만으로 지켜지지 않습니다. 외부 요청을 걸러내는 경계가 있어야 중요한 일이 실제 시간표에 남습니다.",
        example:
          "답장을 너무 빨리 해주는 습관은 친절해 보이지만, 결국 깊은 작업 시간을 계속 잘게 나눕니다. 경계가 없으면 타인의 긴급함이 내 하루를 결정합니다.",
        imageTitle: "좋은 경계는 무례가 아니라 보호 장치입니다",
        imageBody:
          "무엇이 중요한지 안다면, 그것을 지키는 규칙도 함께 있어야 합니다. 경계는 내 집중을 대신 지켜주는 시스템입니다.",
        recapBullets: [
          "우선순위는 경계가 있어야 현실이 된다.",
          "타인의 긴급함이 내 일정을 먹어치우기 쉽다.",
          "작은 규칙이 큰 집중을 보호한다."
        ],
        practiceTitle: "응답 규칙 정하기",
        practiceBody:
          "메신저나 메일에 즉시 반응하지 않는 구간을 정해 보세요. 생각보다 많은 집중 시간이 되돌아옵니다.",
        question:
          "깊이 있는 일을 보호하려면 가장 먼저 필요한 것은 무엇일까요?",
        choices: [
          "더 많은 멀티태스킹",
          "외부 요청이 들어오는 방식을 제한하는 경계"
        ],
        correctChoice: 1,
        explanation:
          "정답은 경계입니다. 우선순위가 실제 캘린더에 남으려면 외부 입력을 조절하는 규칙이 있어야 합니다.",
        completionTitle: "집중을 지키는 울타리를 세웠습니다",
        completionBody:
          "이제 중요한 일을 지키는 방식이 의지가 아니라 구조가 됩니다."
      },
      {
        slug: "explore-before-commit",
        order: 3,
        title: "충분히 탐색한 뒤 선별하기",
        durationMin: 4,
        thumbnail: "lantern-map",
        hook:
          "무작정 열심히 하기보다, 먼저 충분히 탐색하고 좋은 것만 고르는 편이 장기적으로 더 강합니다. 에센셜리즘은 선별의 품질을 높이는 데 시간을 씁니다.",
        example:
          "기회가 생길 때마다 즉시 붙잡으면 일정은 가득 차지만 만족도는 낮아집니다. 반대로 충분히 살핀 뒤 선택하면 적게 해도 밀도가 높아집니다.",
        imageTitle: "좋은 선택은 충분한 탐색에서 나옵니다",
        imageBody:
          "바쁘다는 이유로 선별을 건너뛰면 나중에 더 큰 비용을 치르게 됩니다. 탐색은 낭비가 아니라 정확도를 높이는 투자입니다.",
        recapBullets: [
          "빠른 수락은 종종 낮은 품질의 선택으로 이어진다.",
          "탐색은 결정의 정확도를 높이는 과정이다.",
          "적게 선택할수록 더 깊게 몰입할 수 있다."
        ],
        practiceTitle: "즉답 대신 보류하기",
        practiceBody:
          "중요한 제안이 오면 바로 수락하지 말고, 하루만 보류해 보세요. 선별의 질이 눈에 띄게 달라집니다.",
        question:
          "좋은 기회를 고르는 능력을 높이려면 무엇이 필요할까요?",
        choices: [
          "즉시 결정하는 속도",
          "충분히 탐색하고 비교할 시간을 확보하는 것"
        ],
        correctChoice: 1,
        explanation:
          "정답은 탐색 시간입니다. 에센셜리즘은 더 많이 잡는 전략이 아니라, 더 정확히 고르는 전략입니다.",
        completionTitle: "선택의 정확도가 올라갔습니다",
        completionBody:
          "이제 바쁨보다 선별 품질을 더 중요한 지표로 보게 됩니다."
      },
      {
        slug: "protect-the-core",
        order: 4,
        title: "핵심 시간을 먼저 보호하기",
        durationMin: 4,
        thumbnail: "focus-arch",
        hook:
          "가장 중요한 일을 남는 시간에 하려 하면 거의 항상 밀립니다. 핵심 시간은 남는 시간이 아니라 먼저 배정되는 시간이 되어야 합니다.",
        example:
          "회의와 잡무를 다 처리한 뒤 집중 작업을 하려 하면 에너지가 이미 소진돼 있습니다. 핵심은 하루 끝이 아니라 하루 중심에 들어가야 합니다.",
        imageTitle: "핵심은 일정의 빈칸이 아니라 중심입니다",
        imageBody:
          "우선순위가 진짜라면 캘린더에서 먼저 자리를 차지해야 합니다. 그렇지 않으면 늘 더 시끄러운 일이 그 자리를 가져갑니다.",
        recapBullets: [
          "핵심 작업은 남는 시간에 두면 거의 지켜지지 않는다.",
          "중요한 일은 일정의 중심에 먼저 고정한다.",
          "캘린더 배치가 실제 우선순위를 드러낸다."
        ],
        practiceTitle: "핵심 블록 선점하기",
        practiceBody:
          "다음 주 일정에서 가장 중요한 일에 먼저 두 시간 블록을 배정해 보세요. 나머지 일정은 그 뒤에 맞추는 편이 훨씬 강합니다.",
        question:
          "정말 중요한 일을 지키는 가장 현실적인 방법은 무엇일까요?",
        choices: [
          "잡무가 끝난 뒤 남는 시간에 넣는다",
          "가장 먼저 일정 블록을 선점한다"
        ],
        correctChoice: 1,
        explanation:
          "정답은 먼저 일정 블록을 선점하는 것입니다. 실제 우선순위는 마음속 결심보다 캘린더 배치에서 드러납니다.",
        completionTitle: "세 번째 책도 준비되었습니다",
        completionBody:
          "짧고 강한 리듬으로 읽는 구조는 다른 주제에도 그대로 확장할 수 있습니다."
      }
    ]
  })
];

export const demoBooks = books;

export function getBookBySlug(bookSlug: string) {
  return books.find((book) => book.slug === bookSlug) ?? null;
}

export function getIdeaBySlug(bookSlug: string, ideaSlug: string) {
  const book = getBookBySlug(bookSlug);

  if (!book) {
    return null;
  }

  return book.ideas.find((idea) => idea.slug === ideaSlug) ?? null;
}

export function getNextIdeaSlug(bookSlug: string, ideaSlug: string) {
  const book = getBookBySlug(bookSlug);

  if (!book) {
    return null;
  }

  const currentIndex = book.ideas.findIndex((idea) => idea.slug === ideaSlug);

  if (currentIndex < 0 || currentIndex === book.ideas.length - 1) {
    return null;
  }

  return book.ideas[currentIndex + 1]?.slug ?? null;
}
