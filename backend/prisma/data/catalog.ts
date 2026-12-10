// 리그·클럽·유니폼 원본 데이터. 시드(prisma/seed.ts)와 사진 생성 스크립트가 함께 쓴다.
// 클럽 이름과 팀 컬러만 쓴다 (엠블럼·공식 사진 사용 금지, docs/ARCHITECTURE.md 참고).

export type Pattern = "SOLID" | "STRIPES" | "HOOPS" | "HALVES" | "SASH" | "SLEEVES";
/** [패턴, 바탕색, 보조색, 트림(칼라)색] */
export type Kit = [Pattern, string, string, string];

export type LeagueSeed = {
  slug: string;
  name: string;
  nameKo: string;
  country: string;
  /** 리그 대표 사진 검색어 (Wikimedia Commons) */
  photoQuery: string;
};

export type ClubSeed = {
  league: string;
  slug: string;
  name: string;
  nameKo: string;
  short: string;
  brand: string;
  accent: string;
  home: Kit;
  away: Kit;
  third: Kit;
  /** 배너 사진: 팀 별명·상징이 된 동물이나 상징물, 없으면 연고 도시 */
  symbol: string;
  /** 홈 구장 (영어 위키백과 문서 제목). 있으면 배너로 구장 사진을 쓴다 */
  stadium?: string;
  photoQuery: string;
};

export const LEAGUES: LeagueSeed[] = [
  { slug: "premier-league", name: "Premier League", nameKo: "프리미어리그", country: "England", photoQuery: "London Tower Bridge dusk" },
  { slug: "serie-a", name: "Serie A", nameKo: "세리에 A", country: "Italy", photoQuery: "Rome Colosseum" },
  { slug: "laliga", name: "LaLiga", nameKo: "라리가", country: "Spain", photoQuery: "Gran Via Madrid Metropolis building" },
];

const S = (p: Pattern, a: string, b: string, t: string): Kit => [p, a, b, t];
const solid = (a: string, t: string): Kit => ["SOLID", a, a, t];

export const CLUBS: ClubSeed[] = [
  // ── Premier League ──────────────────────────────────────────────
  { league: "premier-league", slug: "arsenal", name: "Arsenal", nameKo: "아스널", short: "ARS", brand: "#DB0007", accent: "#F5D27A",
    home: S("SLEEVES", "#DB0007", "#FFFFFF", "#FFFFFF"), away: solid("#1F2A44", "#E8C27A"), third: solid("#C9E4F2", "#1F2A44"),
    symbol: "홈 구장 에미레이츠 스타디움", stadium: "Emirates Stadium", photoQuery: "Emirates Stadium stadium" },
  { league: "premier-league", slug: "aston-villa", name: "Aston Villa", nameKo: "애스턴 빌라", short: "AVL", brand: "#670E36", accent: "#95BFE5",
    home: S("SLEEVES", "#670E36", "#95BFE5", "#95BFE5"), away: solid("#F2F2F2", "#670E36"), third: solid("#0B1E3A", "#95BFE5"),
    symbol: "홈 구장 빌라 파크", stadium: "Villa Park", photoQuery: "Villa Park stadium" },
  { league: "premier-league", slug: "bournemouth", name: "Bournemouth", nameKo: "본머스", short: "BOU", brand: "#DA291C", accent: "#111111",
    home: S("STRIPES", "#DA291C", "#111111", "#111111"), away: solid("#FFFFFF", "#DA291C"), third: solid("#6FB7C9", "#111111"),
    symbol: "홈 구장 바이탈리티 스타디움", stadium: "Dean Court", photoQuery: "Dean Court stadium" },
  { league: "premier-league", slug: "brentford", name: "Brentford", nameKo: "브렌트퍼드", short: "BRE", brand: "#E30613", accent: "#FFFFFF",
    home: S("STRIPES", "#E30613", "#FFFFFF", "#111111"), away: S("HOOPS", "#111111", "#2B2B2B", "#E30613"), third: solid("#F5D33A", "#111111"),
    symbol: "홈 구장 지테크 커뮤니티 스타디움", stadium: "Brentford Community Stadium", photoQuery: "Brentford Community Stadium stadium" },
  { league: "premier-league", slug: "brighton", name: "Brighton", nameKo: "브라이턴", short: "BHA", brand: "#0057B8", accent: "#FFCD00",
    home: S("STRIPES", "#0057B8", "#FFFFFF", "#0057B8"), away: solid("#FFCD00", "#0057B8"), third: solid("#1B1B1B", "#FFCD00"),
    symbol: "홈 구장 아멕스 스타디움", stadium: "Falmer Stadium", photoQuery: "Falmer Stadium stadium" },
  { league: "premier-league", slug: "burnley", name: "Burnley", nameKo: "번리", short: "BUR", brand: "#6C1D45", accent: "#99D6EA",
    home: S("SLEEVES", "#6C1D45", "#99D6EA", "#99D6EA"), away: solid("#99D6EA", "#6C1D45"), third: solid("#F2F2F2", "#6C1D45"),
    symbol: "홈 구장 터프 무어", stadium: "Turf Moor", photoQuery: "Turf Moor stadium" },
  { league: "premier-league", slug: "chelsea", name: "Chelsea", nameKo: "첼시", short: "CHE", brand: "#034694", accent: "#DBA111",
    home: solid("#034694", "#FFFFFF"), away: solid("#F5F1E6", "#034694"), third: solid("#151515", "#DBA111"),
    symbol: "홈 구장 스탬퍼드 브리지", stadium: "Stamford Bridge (stadium)", photoQuery: "Stamford Bridge (stadium) stadium" },
  { league: "premier-league", slug: "crystal-palace", name: "Crystal Palace", nameKo: "크리스탈 팰리스", short: "CRY", brand: "#1B458F", accent: "#C4122E",
    home: S("STRIPES", "#C4122E", "#1B458F", "#1B458F"), away: solid("#FFFFFF", "#C4122E"), third: S("HALVES", "#F2C14E", "#1B458F", "#1B458F"),
    symbol: "홈 구장 셀허스트 파크", stadium: "Selhurst Park", photoQuery: "Selhurst Park stadium" },
  { league: "premier-league", slug: "everton", name: "Everton", nameKo: "에버턴", short: "EVE", brand: "#003399", accent: "#FFFFFF",
    home: solid("#003399", "#FFFFFF"), away: solid("#F2E3C6", "#003399"), third: S("HALVES", "#2B2B2B", "#7FC4E8", "#FFFFFF"),
    symbol: "홈 구장 힐 디킨슨 스타디움", stadium: "Hill Dickinson Stadium", photoQuery: "Hill Dickinson Stadium stadium" },
  { league: "premier-league", slug: "fulham", name: "Fulham", nameKo: "풀럼", short: "FUL", brand: "#111111", accent: "#CC0000",
    home: solid("#FFFFFF", "#111111"), away: solid("#111111", "#CC0000"), third: S("SASH", "#FFFFFF", "#CC0000", "#111111"),
    symbol: "홈 구장 크레이븐 코티지", stadium: "Craven Cottage", photoQuery: "Craven Cottage stadium" },
  { league: "premier-league", slug: "leeds", name: "Leeds United", nameKo: "리즈 유나이티드", short: "LEE", brand: "#1D428A", accent: "#FFCD00",
    home: solid("#FFFFFF", "#1D428A"), away: solid("#1D428A", "#FFCD00"), third: solid("#FFCD00", "#1D428A"),
    symbol: "홈 구장 엘런드 로드", stadium: "Elland Road", photoQuery: "Elland Road stadium" },
  { league: "premier-league", slug: "liverpool", name: "Liverpool", nameKo: "리버풀", short: "LIV", brand: "#C8102E", accent: "#00B2A9",
    home: solid("#C8102E", "#FFFFFF"), away: solid("#F4F1E8", "#C8102E"), third: solid("#0F1F2E", "#00B2A9"),
    symbol: "홈 구장 안필드", stadium: "Anfield", photoQuery: "Anfield stadium" },
  { league: "premier-league", slug: "man-city", name: "Manchester City", nameKo: "맨체스터 시티", short: "MCI", brand: "#6CABDD", accent: "#1C2C5B",
    home: solid("#6CABDD", "#1C2C5B"), away: solid("#1C2C5B", "#6CABDD"), third: solid("#EDE7DA", "#6CABDD"),
    symbol: "홈 구장 에티하드 스타디움", stadium: "City of Manchester Stadium", photoQuery: "City of Manchester Stadium stadium" },
  { league: "premier-league", slug: "man-utd", name: "Manchester United", nameKo: "맨체스터 유나이티드", short: "MUN", brand: "#DA291C", accent: "#FBE122",
    home: solid("#DA291C", "#FFFFFF"), away: solid("#F2F2F2", "#111111"), third: solid("#111111", "#FBE122"),
    symbol: "홈 구장 올드 트래퍼드", stadium: "Old Trafford", photoQuery: "Old Trafford stadium" },
  { league: "premier-league", slug: "newcastle", name: "Newcastle United", nameKo: "뉴캐슬 유나이티드", short: "NEW", brand: "#241F20", accent: "#41B6E6",
    home: S("STRIPES", "#241F20", "#FFFFFF", "#241F20"), away: solid("#41B6E6", "#241F20"), third: solid("#6E1D2E", "#F2F2F2"),
    symbol: "홈 구장 세인트 제임스 파크", stadium: "St James' Park", photoQuery: "St James' Park stadium" },
  { league: "premier-league", slug: "nottingham-forest", name: "Nottingham Forest", nameKo: "노팅엄 포레스트", short: "NFO", brand: "#DD0000", accent: "#FFFFFF",
    home: solid("#DD0000", "#FFFFFF"), away: solid("#FFFFFF", "#DD0000"), third: solid("#0A2A4A", "#DD0000"),
    symbol: "홈 구장 시티 그라운드", stadium: "City Ground", photoQuery: "City Ground stadium" },
  { league: "premier-league", slug: "sunderland", name: "Sunderland", nameKo: "선덜랜드", short: "SUN", brand: "#EB172B", accent: "#FFFFFF",
    home: S("STRIPES", "#EB172B", "#FFFFFF", "#111111"), away: solid("#111111", "#EB172B"), third: solid("#E6D9B8", "#EB172B"),
    symbol: "홈 구장 스타디움 오브 라이트", stadium: "Stadium of Light", photoQuery: "Stadium of Light stadium" },
  { league: "premier-league", slug: "tottenham", name: "Tottenham Hotspur", nameKo: "토트넘 홋스퍼", short: "TOT", brand: "#132257", accent: "#FFFFFF",
    home: solid("#FFFFFF", "#132257"), away: solid("#132257", "#FFFFFF"), third: solid("#B7E1D3", "#132257"),
    symbol: "홈 구장 토트넘 홋스퍼 스타디움", stadium: "Tottenham Hotspur Stadium", photoQuery: "Tottenham Hotspur Stadium stadium" },
  { league: "premier-league", slug: "west-ham", name: "West Ham United", nameKo: "웨스트햄 유나이티드", short: "WHU", brand: "#7A263A", accent: "#1BB1E7",
    home: S("SLEEVES", "#7A263A", "#1BB1E7", "#1BB1E7"), away: solid("#F2F2F2", "#7A263A"), third: solid("#1BB1E7", "#7A263A"),
    symbol: "홈 구장 런던 스타디움", stadium: "London Stadium", photoQuery: "London Stadium stadium" },
  { league: "premier-league", slug: "wolves", name: "Wolverhampton", nameKo: "울버햄튼", short: "WOL", brand: "#FDB913", accent: "#231F20",
    home: solid("#FDB913", "#231F20"), away: solid("#231F20", "#FDB913"), third: solid("#F2F2F2", "#FDB913"),
    symbol: "홈 구장 몰리뉴 스타디움", stadium: "Molineux Stadium", photoQuery: "Molineux Stadium stadium" },

  // ── Serie A ─────────────────────────────────────────────────────
  { league: "serie-a", slug: "atalanta", name: "Atalanta", nameKo: "아탈란타", short: "ATA", brand: "#1E71B8", accent: "#111111",
    home: S("STRIPES", "#1E71B8", "#111111", "#111111"), away: solid("#FFFFFF", "#1E71B8"), third: solid("#5B6770", "#1E71B8"),
    symbol: "홈 구장 게비스 스타디움", stadium: "Stadio Atleti Azzurri d'Italia", photoQuery: "Stadio Atleti Azzurri d'Italia stadium" },
  { league: "serie-a", slug: "bologna", name: "Bologna", nameKo: "볼로냐", short: "BOL", brand: "#A21C26", accent: "#1A2F48",
    home: S("STRIPES", "#A21C26", "#1A2F48", "#1A2F48"), away: solid("#FFFFFF", "#A21C26"), third: solid("#1A2F48", "#A21C26"),
    symbol: "홈 구장 스타디오 레나토 달라라", stadium: "Stadio Renato Dall'Ara", photoQuery: "Stadio Renato Dall'Ara stadium" },
  { league: "serie-a", slug: "cagliari", name: "Cagliari", nameKo: "칼리아리", short: "CAG", brand: "#A6192E", accent: "#002350",
    home: S("HALVES", "#A6192E", "#002350", "#FFFFFF"), away: solid("#FFFFFF", "#A6192E"), third: solid("#002350", "#A6192E"),
    symbol: "홈 구장 우니폴 도무스", stadium: "Unipol Domus", photoQuery: "Unipol Domus stadium" },
  { league: "serie-a", slug: "como", name: "Como", nameKo: "코모", short: "COM", brand: "#1C3F94", accent: "#FFFFFF",
    home: solid("#1C3F94", "#FFFFFF"), away: solid("#FFFFFF", "#1C3F94"), third: solid("#9BB7D4", "#1C3F94"),
    symbol: "홈 구장 스타디오 주세페 시니갈리아", stadium: "Stadio Giuseppe Sinigaglia", photoQuery: "Stadio Giuseppe Sinigaglia stadium" },
  { league: "serie-a", slug: "cremonese", name: "Cremonese", nameKo: "크레모네세", short: "CRE", brand: "#C8102E", accent: "#A7A9AC",
    home: S("STRIPES", "#C8102E", "#A7A9AC", "#111111"), away: solid("#FFFFFF", "#C8102E"), third: solid("#2B2B2B", "#C8102E"),
    symbol: "홈 구장 스타디오 조반니 지니", stadium: "Stadio Giovanni Zini", photoQuery: "Stadio Giovanni Zini stadium" },
  { league: "serie-a", slug: "fiorentina", name: "Fiorentina", nameKo: "피오렌티나", short: "FIO", brand: "#482E92", accent: "#FFFFFF",
    home: solid("#482E92", "#FFFFFF"), away: solid("#FFFFFF", "#482E92"), third: solid("#B23A48", "#482E92"),
    symbol: "홈 구장 스타디오 아르테미오 프랑키", stadium: "Stadio Artemio Franchi", photoQuery: "Stadio Artemio Franchi stadium" },
  { league: "serie-a", slug: "genoa", name: "Genoa", nameKo: "제노아", short: "GEN", brand: "#AD0024", accent: "#002147",
    home: S("HALVES", "#AD0024", "#002147", "#FFFFFF"), away: solid("#FFFFFF", "#AD0024"), third: solid("#111111", "#AD0024"),
    symbol: "홈 구장 스타디오 루이지 페라리스", stadium: "Stadio Luigi Ferraris", photoQuery: "Stadio Luigi Ferraris stadium" },
  { league: "serie-a", slug: "verona", name: "Hellas Verona", nameKo: "엘라스 베로나", short: "VER", brand: "#003A7D", accent: "#FFD200",
    home: solid("#003A7D", "#FFD200"), away: solid("#FFD200", "#003A7D"), third: solid("#FFFFFF", "#003A7D"),
    symbol: "홈 구장 스타디오 벤테고디", stadium: "Stadio Marcantonio Bentegodi", photoQuery: "Stadio Marcantonio Bentegodi stadium" },
  { league: "serie-a", slug: "inter", name: "Inter", nameKo: "인테르", short: "INT", brand: "#0068A8", accent: "#111111",
    home: S("STRIPES", "#0068A8", "#111111", "#111111"), away: solid("#FFFFFF", "#0068A8"), third: solid("#F2C14E", "#111111"),
    symbol: "홈 구장 산 시로", photoQuery: "Stadio Giuseppe Meazza" },
  { league: "serie-a", slug: "juventus", name: "Juventus", nameKo: "유벤투스", short: "JUV", brand: "#111111", accent: "#FFFFFF",
    home: S("STRIPES", "#FFFFFF", "#111111", "#111111"), away: solid("#F2D7DD", "#111111"), third: solid("#1F2A44", "#F2C14E"),
    symbol: "홈 구장 알리안츠 스타디움", stadium: "Juventus Stadium", photoQuery: "Juventus Stadium stadium" },
  { league: "serie-a", slug: "lazio", name: "Lazio", nameKo: "라치오", short: "LAZ", brand: "#87D8F7", accent: "#1A2F48",
    home: solid("#87D8F7", "#FFFFFF"), away: solid("#1A2F48", "#87D8F7"), third: solid("#FFFFFF", "#87D8F7"),
    symbol: "홈 구장 스타디오 올림피코", stadium: "Stadio Olimpico", photoQuery: "Stadio Olimpico stadium" },
  { league: "serie-a", slug: "lecce", name: "Lecce", nameKo: "레체", short: "LEC", brand: "#E4002B", accent: "#FFD200",
    home: S("STRIPES", "#FFD200", "#E4002B", "#E4002B"), away: solid("#FFFFFF", "#E4002B"), third: solid("#111111", "#FFD200"),
    symbol: "홈 구장 스타디오 비아 델 마레", stadium: "Stadio Via del Mare", photoQuery: "Stadio Via del Mare stadium" },
  { league: "serie-a", slug: "milan", name: "AC Milan", nameKo: "AC 밀란", short: "MIL", brand: "#FB090B", accent: "#111111",
    home: S("STRIPES", "#FB090B", "#111111", "#111111"), away: solid("#FFFFFF", "#FB090B"), third: solid("#1F2A44", "#FB090B"),
    symbol: "홈 구장 산 시로", stadium: "San Siro", photoQuery: "San Siro stadium" },
  { league: "serie-a", slug: "napoli", name: "Napoli", nameKo: "나폴리", short: "NAP", brand: "#12A0D7", accent: "#003C82",
    home: solid("#12A0D7", "#FFFFFF"), away: solid("#FFFFFF", "#12A0D7"), third: solid("#003C82", "#12A0D7"),
    symbol: "홈 구장 스타디오 디에고 아르만도 마라도나", stadium: "Stadio Diego Armando Maradona", photoQuery: "Stadio Diego Armando Maradona stadium" },
  { league: "serie-a", slug: "parma", name: "Parma", nameKo: "파르마", short: "PAR", brand: "#FFD200", accent: "#1B3D8F",
    home: solid("#FFFFFF", "#111111"), away: solid("#FFD200", "#1B3D8F"), third: solid("#1B3D8F", "#FFD200"),
    symbol: "홈 구장 스타디오 엔니오 타르디니", stadium: "Stadio Ennio Tardini", photoQuery: "Stadio Ennio Tardini stadium" },
  { league: "serie-a", slug: "pisa", name: "Pisa", nameKo: "피사", short: "PIS", brand: "#1E3A8A", accent: "#111111",
    home: S("STRIPES", "#1E3A8A", "#111111", "#111111"), away: solid("#FFFFFF", "#1E3A8A"), third: solid("#C8102E", "#1E3A8A"),
    symbol: "홈 구장 아레나 가리발디", stadium: "Arena Garibaldi – Stadio Romeo Anconetani", photoQuery: "Arena Garibaldi – Stadio Romeo Anconetani stadium" },
  { league: "serie-a", slug: "roma", name: "Roma", nameKo: "AS 로마", short: "ROM", brand: "#8E1F2F", accent: "#F0BC42",
    home: solid("#8E1F2F", "#F0BC42"), away: solid("#FFFFFF", "#8E1F2F"), third: solid("#111111", "#F0BC42"),
    symbol: "홈 구장 스타디오 올림피코", photoQuery: "Stadio Olimpico Roma curva" },
  { league: "serie-a", slug: "sassuolo", name: "Sassuolo", nameKo: "사수올로", short: "SAS", brand: "#00A752", accent: "#111111",
    home: S("STRIPES", "#00A752", "#111111", "#111111"), away: solid("#FFFFFF", "#00A752"), third: solid("#2B2B2B", "#00A752"),
    symbol: "홈 구장 마페이 스타디움", stadium: "Mapei Stadium – Città del Tricolore", photoQuery: "Mapei Stadium – Città del Tricolore stadium" },
  { league: "serie-a", slug: "torino", name: "Torino", nameKo: "토리노", short: "TOR", brand: "#8A1E03", accent: "#FFFFFF",
    home: solid("#8A1E03", "#FFFFFF"), away: solid("#FFFFFF", "#8A1E03"), third: solid("#1F2A44", "#8A1E03"),
    symbol: "홈 구장 스타디오 올림피코 그란데 토리노", stadium: "Stadio Olimpico Grande Torino", photoQuery: "Stadio Olimpico Grande Torino stadium" },
  { league: "serie-a", slug: "udinese", name: "Udinese", nameKo: "우디네세", short: "UDI", brand: "#111111", accent: "#FFFFFF",
    home: S("STRIPES", "#111111", "#FFFFFF", "#111111"), away: solid("#FFFFFF", "#111111"), third: solid("#C9B27C", "#111111"),
    symbol: "홈 구장 스타디오 프리울리", stadium: "Stadio Friuli", photoQuery: "Stadio Friuli stadium" },

  // ── LaLiga ──────────────────────────────────────────────────────
  { league: "laliga", slug: "alaves", name: "Alavés", nameKo: "알라베스", short: "ALA", brand: "#0761AF", accent: "#FFFFFF",
    home: S("STRIPES", "#0761AF", "#FFFFFF", "#0761AF"), away: solid("#111111", "#0761AF"), third: solid("#F2C14E", "#0761AF"),
    symbol: "홈 구장 멘디소로차", stadium: "Mendizorrotza Stadium", photoQuery: "Mendizorrotza Stadium stadium" },
  { league: "laliga", slug: "athletic", name: "Athletic Club", nameKo: "아틀레틱 빌바오", short: "ATH", brand: "#EE2523", accent: "#111111",
    home: S("STRIPES", "#EE2523", "#FFFFFF", "#111111"), away: solid("#111111", "#EE2523"), third: solid("#2E7D5B", "#FFFFFF"),
    symbol: "홈 구장 산 마메스", stadium: "San Mamés Stadium", photoQuery: "San Mamés Stadium stadium" },
  { league: "laliga", slug: "atletico", name: "Atlético Madrid", nameKo: "아틀레티코 마드리드", short: "ATM", brand: "#CB3524", accent: "#262F61",
    home: S("STRIPES", "#CB3524", "#FFFFFF", "#262F61"), away: solid("#262F61", "#CB3524"), third: solid("#F2C14E", "#262F61"),
    symbol: "홈 구장 메트로폴리타노", stadium: "Metropolitano Stadium", photoQuery: "Metropolitano Stadium stadium" },
  { league: "laliga", slug: "barcelona", name: "Barcelona", nameKo: "바르셀로나", short: "BAR", brand: "#A50044", accent: "#004D98",
    home: S("STRIPES", "#A50044", "#004D98", "#EDBB00"), away: solid("#EDBB00", "#A50044"), third: solid("#111111", "#EDBB00"),
    symbol: "홈 구장 캄 노우", photoQuery: "Spotify Camp Nou stadium" },
  { league: "laliga", slug: "celta", name: "Celta Vigo", nameKo: "셀타 비고", short: "CEL", brand: "#8AC3EE", accent: "#E5254E",
    home: solid("#8AC3EE", "#FFFFFF"), away: solid("#111111", "#8AC3EE"), third: solid("#E5254E", "#FFFFFF"),
    symbol: "홈 구장 발라이도스", stadium: "Balaídos", photoQuery: "Balaídos stadium" },
  { league: "laliga", slug: "elche", name: "Elche", nameKo: "엘체", short: "ELC", brand: "#05642C", accent: "#FFFFFF",
    home: solid("#FFFFFF", "#05642C"), away: solid("#05642C", "#FFFFFF"), third: solid("#111111", "#05642C"),
    symbol: "홈 구장 마누엘 마르티네스 발레로", stadium: "Estadio Manuel Martínez Valero", photoQuery: "Estadio Manuel Martínez Valero stadium" },
  { league: "laliga", slug: "espanyol", name: "Espanyol", nameKo: "에스파뇰", short: "ESP", brand: "#007FC8", accent: "#FFFFFF",
    home: S("STRIPES", "#007FC8", "#FFFFFF", "#007FC8"), away: solid("#F2C14E", "#007FC8"), third: solid("#111111", "#007FC8"),
    symbol: "홈 구장 RCDE 스타디움", stadium: "RCDE Stadium", photoQuery: "RCDE Stadium stadium" },
  { league: "laliga", slug: "getafe", name: "Getafe", nameKo: "헤타페", short: "GET", brand: "#005999", accent: "#FFFFFF",
    home: solid("#005999", "#FFFFFF"), away: solid("#FFFFFF", "#005999"), third: solid("#C8102E", "#005999"),
    symbol: "홈 구장 콜리세움 알폰소 페레스", stadium: "Coliseum Alfonso Pérez", photoQuery: "Coliseum Alfonso Pérez stadium" },
  { league: "laliga", slug: "girona", name: "Girona", nameKo: "지로나", short: "GIR", brand: "#CD2534", accent: "#FFFFFF",
    home: S("STRIPES", "#CD2534", "#FFFFFF", "#CD2534"), away: solid("#111111", "#CD2534"), third: solid("#9BB7D4", "#CD2534"),
    symbol: "홈 구장 몬틸리비", stadium: "Estadi Montilivi", photoQuery: "Estadi Montilivi stadium" },
  { league: "laliga", slug: "levante", name: "Levante", nameKo: "레반테", short: "LEV", brand: "#B4053F", accent: "#00519D",
    home: S("STRIPES", "#B4053F", "#00519D", "#B4053F"), away: solid("#FFFFFF", "#B4053F"), third: solid("#111111", "#B4053F"),
    symbol: "홈 구장 시우타트 데 발렌시아", stadium: "Estadi Ciutat de València", photoQuery: "Estadi Ciutat de València stadium" },
  { league: "laliga", slug: "mallorca", name: "Mallorca", nameKo: "마요르카", short: "MLL", brand: "#E20613", accent: "#111111",
    home: solid("#E20613", "#111111"), away: solid("#FFFFFF", "#E20613"), third: solid("#111111", "#E20613"),
    symbol: "홈 구장 손 모이스", stadium: "Estadi Mallorca Son Moix", photoQuery: "Estadi Mallorca Son Moix stadium" },
  { league: "laliga", slug: "osasuna", name: "Osasuna", nameKo: "오사수나", short: "OSA", brand: "#D91A21", accent: "#0A346F",
    home: solid("#D91A21", "#0A346F"), away: solid("#FFFFFF", "#D91A21"), third: solid("#0A346F", "#D91A21"),
    symbol: "홈 구장 엘 사다르", stadium: "El Sadar Stadium", photoQuery: "El Sadar Stadium stadium" },
  { league: "laliga", slug: "oviedo", name: "Real Oviedo", nameKo: "레알 오비에도", short: "OVI", brand: "#0045A5", accent: "#FFFFFF",
    home: solid("#0045A5", "#FFFFFF"), away: solid("#FFFFFF", "#0045A5"), third: solid("#2B2B2B", "#0045A5"),
    symbol: "홈 구장 카를로스 타르티에레", stadium: "Estadio Carlos Tartiere", photoQuery: "Estadio Carlos Tartiere stadium" },
  { league: "laliga", slug: "rayo", name: "Rayo Vallecano", nameKo: "라요 바예카노", short: "RAY", brand: "#E53027", accent: "#111111",
    home: S("SASH", "#FFFFFF", "#E53027", "#E53027"), away: solid("#111111", "#E53027"), third: solid("#E53027", "#FFFFFF"),
    symbol: "홈 구장 에스타디오 데 바예카스", stadium: "Estadio de Vallecas", photoQuery: "Estadio de Vallecas stadium" },
  { league: "laliga", slug: "betis", name: "Real Betis", nameKo: "레알 베티스", short: "BET", brand: "#0BB363", accent: "#FFFFFF",
    home: S("STRIPES", "#0BB363", "#FFFFFF", "#0BB363"), away: solid("#111111", "#0BB363"), third: solid("#F2C14E", "#0BB363"),
    symbol: "홈 구장 베니토 비야마린", stadium: "Estadio Benito Villamarín", photoQuery: "Estadio Benito Villamarín stadium" },
  { league: "laliga", slug: "real-madrid", name: "Real Madrid", nameKo: "레알 마드리드", short: "RMA", brand: "#00529F", accent: "#FEBE10",
    home: solid("#FFFFFF", "#FEBE10"), away: solid("#00529F", "#FFFFFF"), third: solid("#111111", "#FEBE10"),
    symbol: "홈 구장 산티아고 베르나베우", stadium: "Santiago Bernabéu Stadium", photoQuery: "Santiago Bernabéu Stadium stadium" },
  { league: "laliga", slug: "real-sociedad", name: "Real Sociedad", nameKo: "레알 소시에다드", short: "RSO", brand: "#0067B1", accent: "#FFFFFF",
    home: S("STRIPES", "#0067B1", "#FFFFFF", "#0067B1"), away: solid("#F2C14E", "#0067B1"), third: solid("#111111", "#0067B1"),
    symbol: "홈 구장 레알레 아레나 (아노에타)", stadium: "Anoeta Stadium", photoQuery: "Anoeta Stadium stadium" },
  { league: "laliga", slug: "sevilla", name: "Sevilla", nameKo: "세비야", short: "SEV", brand: "#D8001B", accent: "#FFFFFF",
    home: solid("#FFFFFF", "#D8001B"), away: solid("#D8001B", "#FFFFFF"), third: solid("#111111", "#D8001B"),
    symbol: "홈 구장 라몬 산체스 피스후안", stadium: "Ramón Sánchez Pizjuán Stadium", photoQuery: "Ramón Sánchez Pizjuán Stadium stadium" },
  { league: "laliga", slug: "valencia", name: "Valencia", nameKo: "발렌시아", short: "VAL", brand: "#111111", accent: "#EE3524",
    home: solid("#FFFFFF", "#111111"), away: solid("#111111", "#EE3524"), third: solid("#EE3524", "#111111"),
    symbol: "홈 구장 메스타야", stadium: "Mestalla Stadium", photoQuery: "Mestalla Stadium stadium" },
  { league: "laliga", slug: "villarreal", name: "Villarreal", nameKo: "비야레알", short: "VIL", brand: "#FFE667", accent: "#005187",
    home: solid("#FFE667", "#005187"), away: solid("#005187", "#FFE667"), third: solid("#111111", "#FFE667"),
    symbol: "홈 구장 에스타디오 데 라 세라미카", stadium: "Estadio de la Cerámica", photoQuery: "Estadio de la Cerámica stadium" },
];
