// Syllabus map for UPSC CSE. Text is [English, Tamil].
// node: id, t (title), pts (what to study), read (sources), gens (CSAT generators for practice)

export const SUBJECTS = {
  history: ['History', 'வரலாறு'],
  geography: ['Geography', 'புவியியல்'],
  polity: ['Polity', 'அரசியலமைப்பு'],
  economy: ['Economy', 'பொருளாதாரம்'],
  environment: ['Environment', 'சுற்றுச்சூழல்'],
  science: ['Science & Tech', 'அறிவியல் & தொழில்நுட்பம்'],
  ethics: ['Ethics', 'அறவியல்'],
  csat: ['CSAT', 'திறனறித் தாள் (CSAT)'],
  pyq: ['Previous year papers', 'முந்தைய ஆண்டு வினாத்தாள்கள்'],
}

export const PAPERS = [
  {
    id: 'pre1', t: ['Prelims – GS Paper I', 'முதல்நிலைத் தேர்வு – பொது அறிவு தாள் I'],
    info: ['100 questions · 200 marks · 2 hours · one-third negative marking', '100 வினாக்கள் · 200 மதிப்பெண் · 2 மணி நேரம் · தவறான விடைக்கு மூன்றில் ஒரு பங்கு கழிவு'],
    nodes: [
      { id: 'pre-history', t: ['History of India and the Indian National Movement', 'இந்திய வரலாறு மற்றும் இந்திய தேசிய இயக்கம்'], read: 'NCERT History (Class 6–12), Spectrum – A Brief History of Modern India',
        pts: [
          ['Ancient India: Indus Valley, Vedic age, Mauryas, Guptas, Sangam age', 'பண்டைய இந்தியா: சிந்துவெளி, வேத காலம், மௌரியர், குப்தர், சங்க காலம்'],
          ['Medieval India: Delhi Sultanate, Mughals, Vijayanagara, Bhakti and Sufi movements', 'இடைக்கால இந்தியா: டெல்லி சுல்தானியம், முகலாயர், விஜயநகரம், பக்தி மற்றும் சூஃபி இயக்கங்கள்'],
          ['Modern India: British expansion, land revenue systems, the Revolt of 1857', 'நவீன இந்தியா: ஆங்கிலேயர் விரிவாக்கம், நிலவரி முறைகள், 1857 கிளர்ச்சி'],
          ['Freedom struggle 1885–1947: Moderates, Extremists, Gandhian movements', 'விடுதலைப் போராட்டம் 1885–1947: மிதவாதிகள், தீவிரவாதிகள், காந்திய இயக்கங்கள்'],
          ['Art and culture: architecture, sculpture, literature, dance and music', 'கலை மற்றும் பண்பாடு: கட்டடக்கலை, சிற்பம், இலக்கியம், நடனம், இசை'],
        ] },
      { id: 'pre-geo', t: ['Indian and World Geography', 'இந்திய மற்றும் உலகப் புவியியல்'], read: 'NCERT Geography (Class 6–12), a good school atlas',
        pts: [
          ['Physical geography: earth interior, landforms, climate, oceans', 'இயற்புவியியல்: புவியின் உட்பகுதி, நிலத்தோற்றங்கள், காலநிலை, பெருங்கடல்கள்'],
          ['India: physiography, rivers, monsoon, soils, natural vegetation', 'இந்தியா: நில அமைப்பு, நதிகள், பருவமழை, மண் வகைகள், இயற்கைத் தாவரங்கள்'],
          ['Economic geography: agriculture, minerals, industries, transport', 'பொருளாதாரப் புவியியல்: வேளாண்மை, கனிமங்கள், தொழில்கள், போக்குவரத்து'],
          ['Human geography: population, migration, settlements', 'மானிடப் புவியியல்: மக்கள்தொகை, இடப்பெயர்வு, குடியிருப்புகள்'],
          ['Map work: places in news, straits, passes, national parks', 'வரைபடப் பயிற்சி: செய்திகளில் இடம்பெறும் இடங்கள், நீரிணைகள், கணவாய்கள், தேசியப் பூங்காக்கள்'],
        ] },
      { id: 'pre-polity', t: ['Indian Polity and Governance', 'இந்திய அரசியலமைப்பு மற்றும் ஆளுகை'], read: 'Laxmikanth – Indian Polity, NCERT Class 11 – Indian Constitution at Work',
        pts: [
          ['Making of the Constitution, Preamble, salient features', 'அரசியலமைப்பு உருவாக்கம், முகவுரை, சிறப்பம்சங்கள்'],
          ['Fundamental Rights, Directive Principles, Fundamental Duties', 'அடிப்படை உரிமைகள், அரசு நெறிமுறைக் கோட்பாடுகள், அடிப்படைக் கடமைகள்'],
          ['Union and State executive, Parliament and State Legislatures', 'மத்திய மற்றும் மாநில நிர்வாகம், நாடாளுமன்றம் மற்றும் சட்டமன்றங்கள்'],
          ['Judiciary, constitutional and statutory bodies', 'நீதித்துறை, அரசியலமைப்பு மற்றும் சட்டப்பூர்வ அமைப்புகள்'],
          ['Panchayati Raj, public policy, rights issues', 'பஞ்சாயத்து ராஜ், பொதுக் கொள்கை, உரிமைப் பிரச்சினைகள்'],
        ] },
      { id: 'pre-eco', t: ['Economic and Social Development', 'பொருளாதார மற்றும் சமூக மேம்பாடு'], read: 'NCERT Economics (Class 9–12), Economic Survey, Union Budget summary',
        pts: [
          ['National income, growth and development, inflation', 'தேசிய வருமானம், வளர்ச்சி மற்றும் மேம்பாடு, பணவீக்கம்'],
          ['Money and banking, RBI and monetary policy', 'பணம் மற்றும் வங்கியியல், RBI மற்றும் பணவியல் கொள்கை'],
          ['Budget, taxation, fiscal policy, GST', 'வரவு செலவுத் திட்டம், வரிவிதிப்பு, நிதிக் கொள்கை, GST'],
          ['External sector: balance of payments, trade, exchange rate', 'வெளிநாட்டுத் துறை: செலுத்துநிலைச் சமநிலை, வர்த்தகம், மாற்று விகிதம்'],
          ['Poverty, inclusion, demographics, social sector schemes', 'வறுமை, உள்ளடக்கிய வளர்ச்சி, மக்கள்தொகையியல், சமூகத்துறைத் திட்டங்கள்'],
        ] },
      { id: 'pre-env', t: ['Environment, Ecology, Biodiversity and Climate Change', 'சுற்றுச்சூழல், சூழலியல், பல்லுயிர் மற்றும் காலநிலை மாற்றம்'], read: 'NCERT Biology Class 12 (ecology units), Shankar IAS – Environment',
        pts: [
          ['Ecosystems, food chains, biogeochemical cycles', 'சூழல் அமைப்புகள், உணவுச் சங்கிலிகள், உயிர்ப்புவி வேதிச் சுழற்சிகள்'],
          ['Biodiversity: hotspots, protected areas, species in news', 'பல்லுயிர்: முக்கியப் பகுதிகள், பாதுகாக்கப்பட்ட பகுதிகள், செய்திகளில் இடம்பெறும் உயிரினங்கள்'],
          ['Pollution and waste management', 'மாசுபாடு மற்றும் கழிவு மேலாண்மை'],
          ['Climate change: causes, effects, global agreements', 'காலநிலை மாற்றம்: காரணங்கள், விளைவுகள், உலக ஒப்பந்தங்கள்'],
          ['Environmental laws and institutions in India', 'இந்தியாவின் சுற்றுச்சூழல் சட்டங்கள் மற்றும் நிறுவனங்கள்'],
        ] },
      { id: 'pre-sci', t: ['General Science', 'பொது அறிவியல்'], read: 'NCERT Science (Class 6–10), newspaper science pages',
        pts: [
          ['Physics in daily life: light, sound, electricity, motion', 'அன்றாட வாழ்வில் இயற்பியல்: ஒளி, ஒலி, மின்சாரம், இயக்கம்'],
          ['Chemistry in daily life: acids, metals, polymers, fuels', 'அன்றாட வாழ்வில் வேதியியல்: அமிலங்கள், உலோகங்கள், பலபடிகள், எரிபொருட்கள்'],
          ['Biology: human body, nutrition, diseases, genetics', 'உயிரியல்: மனித உடல், ஊட்டச்சத்து, நோய்கள், மரபியல்'],
          ['Space, nuclear, defence, biotechnology and IT developments', 'விண்வெளி, அணு, பாதுகாப்பு, உயிரித் தொழில்நுட்பம், தகவல் தொழில்நுட்ப வளர்ச்சிகள்'],
        ] },
      { id: 'pre-ca', t: ['Current Events of National and International Importance', 'தேசிய மற்றும் பன்னாட்டு முக்கியத்துவம் வாய்ந்த நடப்பு நிகழ்வுகள்'], read: 'One national newspaper daily, PIB, a monthly current affairs compilation',
        pts: [
          ['Read one newspaper daily and make short notes by syllabus topic', 'தினமும் ஒரு செய்தித்தாள் படித்து, பாடத்திட்டத் தலைப்பு வாரியாகச் சுருக்கக் குறிப்புகள் எழுதவும்'],
          ['Government schemes, reports and indices', 'அரசுத் திட்டங்கள், அறிக்கைகள் மற்றும் குறியீடுகள்'],
          ['International groupings, summits and agreements', 'பன்னாட்டு அமைப்புகள், உச்சிமாநாடுகள் மற்றும் ஒப்பந்தங்கள்'],
          ['Revise 12 to 18 months of current affairs before Prelims', 'முதல்நிலைத் தேர்வுக்கு முன் 12 முதல் 18 மாத நடப்பு நிகழ்வுகளை மீள்பார்வை செய்யவும்'],
        ] },
    ],
  },
  {
    id: 'csat', t: ['Prelims – Paper II (CSAT)', 'முதல்நிலைத் தேர்வு – தாள் II (CSAT)'],
    info: ['80 questions · 200 marks · 2 hours · qualifying at 33%', '80 வினாக்கள் · 200 மதிப்பெண் · 2 மணி நேரம் · தகுதி பெற 33%'],
    nodes: [
      { id: 'csat-comp', t: ['Comprehension', 'பத்தி புரிதல்'], read: 'Previous year CSAT papers, newspaper editorials',
        pts: [
          ['Read the question first, then the passage', 'முதலில் வினாவைப் படித்து, பிறகு பத்தியைப் படிக்கவும்'],
          ['Find the main idea and the assumption behind the passage', 'பத்தியின் மையக் கருத்தையும் அதன் அடிப்படை அனுமானத்தையும் கண்டறியவும்'],
          ['Answer only from the passage, not from outside knowledge', 'பத்தியில் உள்ளதை மட்டும் கொண்டு விடையளிக்கவும்; வெளி அறிவைப் பயன்படுத்த வேண்டாம்'],
          ['The exam passages are in English and Hindi only, so practise in English', 'தேர்வில் பத்திகள் ஆங்கிலம் மற்றும் இந்தியில் மட்டுமே இருக்கும்; எனவே ஆங்கிலத்தில் பயிற்சி செய்யவும்'],
        ] },
      { id: 'csat-reason', gens: ['series', 'code', 'dir'], t: ['Logical Reasoning and Analytical Ability', 'தர்க்க அறிவு மற்றும் பகுப்பாய்வுத் திறன்'], read: 'Previous year CSAT papers, any standard reasoning book',
        pts: [
          ['Number and letter series, coding and decoding', 'எண் மற்றும் எழுத்துத் தொடர்கள், குறியீடு மற்றும் குறிவிலக்கம்'],
          ['Directions, blood relations, seating arrangements', 'திசைகள், இரத்த உறவுகள், அமர்வு ஒழுங்குகள்'],
          ['Syllogisms, statements and conclusions', 'நியாயத் தொடர்கள், கூற்றுகளும் முடிவுகளும்'],
          ['Puzzles and Venn diagrams', 'புதிர்கள் மற்றும் வென் வரைபடங்கள்'],
        ] },
      { id: 'csat-num', gens: ['pct', 'pchg', 'profit', 'si', 'avg', 'ratio', 'work', 'speed', 'lcm', 'ages'], t: ['Basic Numeracy (Class X level)', 'அடிப்படை எண்ணறிவு (பத்தாம் வகுப்பு நிலை)'], read: 'NCERT Maths (Class 8–10), previous year CSAT papers',
        pts: [
          ['Number system, LCM and HCF, divisibility', 'எண் அமைப்பு, மீ.சி.ம மற்றும் மீ.பொ.வ, வகுபடும் தன்மை'],
          ['Percentage, profit and loss, simple and compound interest', 'சதவீதம், இலாப நட்டம், தனிவட்டி மற்றும் கூட்டுவட்டி'],
          ['Ratio, averages, mixtures, ages', 'விகிதம், சராசரி, கலவைகள், வயதுக் கணக்குகள்'],
          ['Time and work, time, speed and distance', 'காலமும் வேலையும், காலம், வேகம் மற்றும் தூரம்'],
          ['Permutation, combination and probability basics', 'வரிசை மாற்றம், சேர்மானம், நிகழ்தகவு அடிப்படைகள்'],
        ] },
      { id: 'csat-di', gens: ['di', 'avg', 'pchg'], t: ['Data Interpretation', 'தரவு விளக்கம்'], read: 'Previous year CSAT papers',
        pts: [
          ['Tables, bar charts, line graphs and pie charts', 'அட்டவணைகள், பட்டை வரைபடங்கள், கோட்டு வரைபடங்கள், வட்ட வரைபடங்கள்'],
          ['Data sufficiency questions', 'தரவுப் போதுமை வினாக்கள்'],
          ['Approximation and quick percentage comparison', 'தோராயக் கணக்கீடு மற்றும் விரைவான சதவீத ஒப்பீடு'],
        ] },
      { id: 'csat-decision', t: ['Decision Making, Problem Solving and Interpersonal Skills', 'முடிவெடுத்தல், சிக்கல் தீர்த்தல் மற்றும் தொடர்புத் திறன்கள்'], read: 'Previous year CSAT papers',
        pts: [
          ['Identify the problem, the people affected and the rules that apply', 'சிக்கல், பாதிக்கப்படுவோர், பொருந்தும் விதிகள் ஆகியவற்றை அடையாளம் காணவும்'],
          ['Prefer lawful, fair and practical options', 'சட்டப்பூர்வமான, நியாயமான, நடைமுறைக்கு உகந்த வழிகளைத் தேர்வு செய்யவும்'],
          ['Communication: listening, clarity, empathy', 'தொடர்பு: கவனமாகக் கேட்டல், தெளிவு, பரிவு'],
        ] },
    ],
  },
  {
    id: 'gs1', mains: true, t: ['Mains – GS 1', 'முதன்மைத் தேர்வு – பொது அறிவு 1'],
    info: ['250 marks · 3 hours · heritage, history, society, geography', '250 மதிப்பெண் · 3 மணி நேரம் · பண்பாடு, வரலாறு, சமூகம், புவியியல்'],
    nodes: [
      { id: 'gs1-culture', t: ['Indian Heritage and Culture', 'இந்தியப் பாரம்பரியம் மற்றும் பண்பாடு'], read: 'NCERT Class 11 – An Introduction to Indian Art, Nitin Singhania – Indian Art and Culture',
        pts: [
          ['Art forms from ancient to modern times', 'பண்டைய காலம் முதல் நவீன காலம் வரையிலான கலை வடிவங்கள்'],
          ['Literature in Sanskrit, Tamil and other languages', 'சமஸ்கிருதம், தமிழ் மற்றும் பிற மொழி இலக்கியங்கள்'],
          ['Temple, Indo-Islamic and colonial architecture', 'கோயில், இந்தோ-இஸ்லாமிய மற்றும் காலனியக் கட்டடக்கலை'],
        ] },
      { id: 'gs1-history', t: ['Modern India, Freedom Struggle, Post-Independence and World History', 'நவீன இந்தியா, விடுதலைப் போராட்டம், விடுதலைக்குப் பிந்தைய இந்தியா, உலக வரலாறு'], read: 'Spectrum – Modern India, NCERT Class 12 – Politics in India since Independence, NCERT world history chapters',
        pts: [
          ['Modern India from the mid-18th century: events, personalities, issues', '18-ஆம் நூற்றாண்டின் நடுப்பகுதி முதல் நவீன இந்தியா: நிகழ்வுகள், ஆளுமைகள், பிரச்சினைகள்'],
          ['Stages of the freedom struggle and contributions from all regions', 'விடுதலைப் போராட்டத்தின் கட்டங்கள் மற்றும் அனைத்துப் பகுதிகளின் பங்களிப்பு'],
          ['Post-independence consolidation and reorganisation of States', 'விடுதலைக்குப் பின் நாட்டின் ஒருங்கிணைப்பு மற்றும் மாநில மறுசீரமைப்பு'],
          ['World history: industrial revolution, world wars, decolonisation', 'உலக வரலாறு: தொழிற்புரட்சி, உலகப் போர்கள், காலனிய விடுதலை'],
          ['Political philosophies: communism, capitalism, socialism', 'அரசியல் தத்துவங்கள்: பொதுவுடைமை, முதலாளித்துவம், சமதர்மம்'],
        ] },
      { id: 'gs1-society', t: ['Indian Society', 'இந்திய சமூகம்'], read: 'NCERT Sociology (Class 11–12)',
        pts: [
          ['Salient features of Indian society and diversity', 'இந்திய சமூகத்தின் சிறப்பம்சங்கள் மற்றும் பன்முகத்தன்மை'],
          ['Role of women, population issues, poverty and development', 'பெண்களின் பங்கு, மக்கள்தொகைப் பிரச்சினைகள், வறுமை மற்றும் மேம்பாடு'],
          ['Urbanisation: problems and remedies', 'நகரமயமாக்கல்: சிக்கல்களும் தீர்வுகளும்'],
          ['Globalisation and its effects on Indian society', 'உலகமயமாக்கலும் இந்திய சமூகத்தில் அதன் தாக்கமும்'],
          ['Social empowerment, communalism, regionalism, secularism', 'சமூக அதிகாரமளித்தல், வகுப்புவாதம், பிராந்தியவாதம், சமயச்சார்பின்மை'],
        ] },
      { id: 'gs1-geo', t: ['World and Indian Geography', 'உலக மற்றும் இந்தியப் புவியியல்'], read: 'NCERT Class 11 – Fundamentals of Physical Geography, G.C. Leong',
        pts: [
          ["Salient features of the world's physical geography", 'உலக இயற்புவியியலின் சிறப்பம்சங்கள்'],
          ['Distribution of key natural resources', 'முக்கிய இயற்கை வளங்களின் பரவல்'],
          ['Factors behind the location of industries', 'தொழிற்சாலைகள் அமைவதற்கான காரணிகள்'],
          ['Earthquakes, tsunamis, volcanoes, cyclones', 'நிலநடுக்கம், சுனாமி, எரிமலை, புயல்'],
          ['Changes in water bodies, ice caps, flora and fauna', 'நீர்நிலைகள், பனிப்படலங்கள், தாவரங்கள் மற்றும் விலங்குகளில் ஏற்படும் மாற்றங்கள்'],
        ] },
    ],
  },
  {
    id: 'gs2', mains: true, t: ['Mains – GS 2', 'முதன்மைத் தேர்வு – பொது அறிவு 2'],
    info: ['250 marks · 3 hours · polity, governance, social justice, international relations', '250 மதிப்பெண் · 3 மணி நேரம் · அரசியலமைப்பு, ஆளுகை, சமூக நீதி, பன்னாட்டு உறவுகள்'],
    nodes: [
      { id: 'gs2-const', t: ['Constitution and Polity', 'அரசியலமைப்பு மற்றும் அரசியல் அமைப்பு'], read: 'Laxmikanth – Indian Polity, important Supreme Court judgments',
        pts: [
          ['Evolution, features, amendments, basic structure', 'வளர்ச்சி, அம்சங்கள், திருத்தங்கள், அடிப்படைக் கட்டமைப்பு'],
          ['Union–State relations, federal issues, devolution to local bodies', 'மத்திய–மாநில உறவுகள், கூட்டாட்சிப் பிரச்சினைகள், உள்ளாட்சிக்கு அதிகாரப் பகிர்வு'],
          ['Separation of powers and dispute redressal', 'அதிகாரப் பிரிவினை மற்றும் தகராறு தீர்வு'],
          ['Parliament, State Legislatures, Executive and Judiciary', 'நாடாளுமன்றம், சட்டமன்றங்கள், நிர்வாகம் மற்றும் நீதித்துறை'],
          ['Representation of the People Act; constitutional, statutory and regulatory bodies', 'மக்கள் பிரதிநிதித்துவச் சட்டம்; அரசியலமைப்பு, சட்டப்பூர்வ, ஒழுங்குமுறை அமைப்புகள்'],
        ] },
      { id: 'gs2-gov', t: ['Governance and Social Justice', 'ஆளுகை மற்றும் சமூக நீதி'], read: 'ARC reports (summaries), government scheme documents, Yojana magazine',
        pts: [
          ['Government policies: design and implementation issues', 'அரசுக் கொள்கைகள்: வடிவமைப்பு மற்றும் செயலாக்கச் சிக்கல்கள்'],
          ['NGOs, self-help groups and other stakeholders in development', 'மேம்பாட்டில் தொண்டு நிறுவனங்கள், சுய உதவிக் குழுக்கள் மற்றும் பிற பங்குதாரர்கள்'],
          ['Welfare schemes for vulnerable sections', 'நலிவுற்ற பிரிவினருக்கான நலத்திட்டங்கள்'],
          ['Health, education, human resources, poverty and hunger', 'சுகாதாரம், கல்வி, மனித வளம், வறுமை மற்றும் பசி'],
          ['Transparency, accountability, e-governance, role of civil services', 'வெளிப்படைத்தன்மை, பொறுப்புடைமை, மின் ஆளுகை, குடிமைப் பணிகளின் பங்கு'],
        ] },
      { id: 'gs2-ir', t: ['International Relations', 'பன்னாட்டு உறவுகள்'], read: 'MEA website, newspaper editorials',
        pts: [
          ['India and its neighbourhood', 'இந்தியாவும் அதன் அண்டை நாடுகளும்'],
          ['Bilateral, regional and global groupings', 'இருதரப்பு, பிராந்திய மற்றும் உலகளாவிய அமைப்புகள்'],
          ["Effect of other countries' policies on India; Indian diaspora", 'பிற நாடுகளின் கொள்கைகளால் இந்தியாவுக்கு ஏற்படும் தாக்கம்; வெளிநாடு வாழ் இந்தியர்கள்'],
          ['International institutions: structure and mandate', 'பன்னாட்டு நிறுவனங்கள்: அமைப்பும் பணி வரம்பும்'],
        ] },
    ],
  },
  {
    id: 'gs3', mains: true, t: ['Mains – GS 3', 'முதன்மைத் தேர்வு – பொது அறிவு 3'],
    info: ['250 marks · 3 hours · economy, agriculture, science, environment, security', '250 மதிப்பெண் · 3 மணி நேரம் · பொருளாதாரம், வேளாண்மை, அறிவியல், சுற்றுச்சூழல், பாதுகாப்பு'],
    nodes: [
      { id: 'gs3-eco', t: ['Indian Economy', 'இந்தியப் பொருளாதாரம்'], read: 'Economic Survey, Union Budget, NCERT Class 11 – Indian Economic Development',
        pts: [
          ['Planning, resource mobilisation, growth and employment', 'திட்டமிடல், வள திரட்டல், வளர்ச்சி மற்றும் வேலைவாய்ப்பு'],
          ['Inclusive growth and government budgeting', 'உள்ளடக்கிய வளர்ச்சி மற்றும் அரசு வரவு செலவுத் திட்டம்'],
          ['Liberalisation and changes in industrial policy', 'தாராளமயமாக்கல் மற்றும் தொழில் கொள்கை மாற்றங்கள்'],
          ['Infrastructure: energy, ports, roads, airports, railways', 'உள்கட்டமைப்பு: ஆற்றல், துறைமுகங்கள், சாலைகள், விமான நிலையங்கள், ரயில்வே'],
          ['Investment models', 'முதலீட்டு மாதிரிகள்'],
        ] },
      { id: 'gs3-agri', t: ['Agriculture and Food Security', 'வேளாண்மை மற்றும் உணவுப் பாதுகாப்பு'], read: 'Economic Survey agriculture chapter, Kurukshetra magazine',
        pts: [
          ['Cropping patterns, irrigation, storage and marketing', 'பயிர் முறைகள், நீர்ப்பாசனம், சேமிப்பு மற்றும் சந்தைப்படுத்தல்'],
          ['Farm subsidies, minimum support price, public distribution system', 'வேளாண் மானியங்கள், குறைந்தபட்ச ஆதரவு விலை, பொது விநியோகத் திட்டம்'],
          ['Food processing industry and supply chains', 'உணவு பதப்படுத்தும் தொழில் மற்றும் விநியோகச் சங்கிலிகள்'],
          ['Land reforms in India', 'இந்தியாவில் நிலச் சீர்திருத்தங்கள்'],
        ] },
      { id: 'gs3-st', t: ['Science and Technology', 'அறிவியல் மற்றும் தொழில்நுட்பம்'], read: 'Newspaper science pages, ISRO and DST websites',
        pts: [
          ['Developments and their applications in everyday life', 'வளர்ச்சிகளும் அன்றாட வாழ்வில் அவற்றின் பயன்பாடுகளும்'],
          ['Achievements of Indians; indigenisation of technology', 'இந்தியர்களின் சாதனைகள்; தொழில்நுட்ப உள்நாட்டுமயமாக்கல்'],
          ['IT, space, computers, robotics, nanotechnology, biotechnology', 'தகவல் தொழில்நுட்பம், விண்வெளி, கணினி, ரோபோட்டிக்ஸ், நானோ தொழில்நுட்பம், உயிரித் தொழில்நுட்பம்'],
          ['Intellectual property rights', 'அறிவுசார் சொத்துரிமைகள்'],
        ] },
      { id: 'gs3-env', t: ['Environment and Disaster Management', 'சுற்றுச்சூழல் மற்றும் பேரிடர் மேலாண்மை'], read: 'Shankar IAS – Environment, NDMA guidelines (summaries)',
        pts: [
          ['Conservation, pollution and degradation', 'பாதுகாப்பு, மாசுபாடு மற்றும் சீரழிவு'],
          ['Environmental impact assessment', 'சுற்றுச்சூழல் தாக்க மதிப்பீடு'],
          ['Disasters: types, preparedness, response, recovery', 'பேரிடர்கள்: வகைகள், முன்னேற்பாடு, மீட்பு, மறுசீரமைப்பு'],
        ] },
      { id: 'gs3-sec', t: ['Internal Security', 'உள்நாட்டுப் பாதுகாப்பு'], read: 'MHA annual report (summary), newspaper editorials',
        pts: [
          ['Links between development and the spread of extremism', 'மேம்பாட்டுக்கும் தீவிரவாதப் பரவலுக்கும் உள்ள தொடர்பு'],
          ['Cyber security, social media and money laundering', 'இணையப் பாதுகாப்பு, சமூக ஊடகங்கள், பண மோசடி'],
          ['Border management, organised crime and terrorism', 'எல்லை மேலாண்மை, ஒழுங்கமைக்கப்பட்ட குற்றம், பயங்கரவாதம்'],
          ['Security forces and agencies and their mandates', 'பாதுகாப்புப் படைகள், முகமைகள் மற்றும் அவற்றின் பணி வரம்புகள்'],
        ] },
    ],
  },
  {
    id: 'gs4', mains: true, t: ['Mains – GS 4 (Ethics)', 'முதன்மைத் தேர்வு – பொது அறிவு 4 (அறவியல்)'],
    info: ['250 marks · 3 hours · theory questions and case studies', '250 மதிப்பெண் · 3 மணி நேரம் · கோட்பாட்டு வினாக்கள் மற்றும் சூழல் ஆய்வுகள்'],
    nodes: [
      { id: 'gs4-basics', t: ['Ethics, Human Interface and Attitude', 'அறம், மனித உறவுகள் மற்றும் மனப்பான்மை'], read: 'Lexicon for Ethics, ARC report – Ethics in Governance',
        pts: [
          ['Essence, determinants and consequences of ethics in human actions', 'மனிதச் செயல்களில் அறத்தின் சாரம், தீர்மானிக்கும் காரணிகள், விளைவுகள்'],
          ['Ethics in private and public relationships', 'தனிப்பட்ட மற்றும் பொது உறவுகளில் அறம்'],
          ['Human values: role of family, society and educational institutions', 'மனித விழுமியங்கள்: குடும்பம், சமூகம், கல்வி நிறுவனங்களின் பங்கு'],
          ['Attitude: content, structure, function, social influence and persuasion', 'மனப்பான்மை: உள்ளடக்கம், அமைப்பு, செயல்பாடு, சமூகத் தாக்கம் மற்றும் இணங்கவைத்தல்'],
        ] },
      { id: 'gs4-aptitude', t: ['Aptitude, Civil Service Values and Emotional Intelligence', 'திறனாய்வு, குடிமைப் பணி விழுமியங்கள் மற்றும் உணர்வுசார் நுண்ணறிவு'], read: 'Lexicon for Ethics, previous year GS 4 papers',
        pts: [
          ['Integrity, impartiality, non-partisanship, objectivity', 'நேர்மை, பாரபட்சமின்மை, கட்சிச் சார்பின்மை, புறநிலை நோக்கு'],
          ['Dedication to public service, empathy, tolerance, compassion', 'பொதுச் சேவையில் அர்ப்பணிப்பு, பரிவு, சகிப்புத்தன்மை, இரக்கம்'],
          ['Emotional intelligence: concepts and use in administration', 'உணர்வுசார் நுண்ணறிவு: கருத்துகளும் நிர்வாகத்தில் பயன்பாடும்'],
        ] },
      { id: 'gs4-thinkers', t: ['Thinkers and Ethics in Public Administration', 'சிந்தனையாளர்கள் மற்றும் பொது நிர்வாகத்தில் அறம்'], read: 'Lexicon for Ethics, quotes of thinkers from previous papers',
        pts: [
          ['Moral thinkers and philosophers from India and the world', 'இந்திய மற்றும் உலக அறச் சிந்தனையாளர்களும் தத்துவஞானிகளும்'],
          ['Ethical dilemmas in government and private institutions', 'அரசு மற்றும் தனியார் நிறுவனங்களில் அறச் சிக்கல்கள்'],
          ['Laws, rules and conscience as sources of ethical guidance', 'அற வழிகாட்டலின் மூலங்களாகச் சட்டங்கள், விதிகள், மனசாட்சி'],
          ['Accountability, ethical governance, corporate governance', 'பொறுப்புடைமை, அறம் சார்ந்த ஆளுகை, நிறுவன ஆளுகை'],
        ] },
      { id: 'gs4-probity', t: ['Probity in Governance and Case Studies', 'ஆளுகையில் நேர்மை மற்றும் சூழல் ஆய்வுகள்'], read: 'ARC report – Ethics in Governance, previous year case studies',
        pts: [
          ['Transparency and the right to information', 'வெளிப்படைத்தன்மை மற்றும் தகவல் அறியும் உரிமை'],
          ['Codes of ethics and conduct, citizens’ charters', 'அற மற்றும் நடத்தை விதித்தொகுப்புகள், குடிமக்கள் சாசனங்கள்'],
          ['Work culture, quality of service delivery, use of public funds', 'பணிப் பண்பாடு, சேவைத் தரம், பொது நிதிப் பயன்பாடு'],
          ['Challenges of corruption', 'ஊழலின் சவால்கள்'],
          ['Case studies: stakeholders, options, decision, justification', 'சூழல் ஆய்வுகள்: பங்குதாரர்கள், வழிகள், முடிவு, நியாயப்படுத்தல்'],
        ] },
    ],
  },
  {
    id: 'essay', mains: true, t: ['Mains – Essay', 'முதன்மைத் தேர்வு – கட்டுரை'],
    info: ['250 marks · 3 hours · two essays of about 1000 to 1200 words each', '250 மதிப்பெண் · 3 மணி நேரம் · சுமார் 1000 முதல் 1200 சொற்கள் கொண்ட இரண்டு கட்டுரைகள்'],
    nodes: [
      { id: 'essay-method', t: ['How to write a UPSC essay', 'UPSC கட்டுரை எழுதும் முறை'], read: 'Previous year essay papers, topper essay copies',
        pts: [
          ['Spend 15 to 20 minutes on planning before writing', 'எழுதத் தொடங்கும் முன் 15 முதல் 20 நிமிடங்கள் திட்டமிடவும்'],
          ['Introduction: a story, quote or fact that leads to the theme', 'முன்னுரை: கருப்பொருளுக்கு இட்டுச் செல்லும் ஒரு கதை, மேற்கோள் அல்லது தகவல்'],
          ['Body: social, political, economic, ethical and environmental dimensions', 'உடல் பகுதி: சமூக, அரசியல், பொருளாதார, அற மற்றும் சுற்றுச்சூழல் பரிமாணங்கள்'],
          ['Give examples, data and the opposite view', 'எடுத்துக்காட்டுகள், தரவுகள் மற்றும் எதிர்க் கருத்தையும் தரவும்'],
          ['Conclusion: balanced, forward-looking and hopeful', 'முடிவுரை: சமநிலையான, எதிர்கால நோக்குடைய, நம்பிக்கையூட்டும் வகையில்'],
        ] },
    ],
  },
]

export const OPTIONALS = ['Agriculture', 'Animal Husbandry and Veterinary Science', 'Anthropology', 'Botany', 'Chemistry', 'Civil Engineering', 'Commerce and Accountancy', 'Economics', 'Electrical Engineering', 'Geography', 'Geology', 'History', 'Law', 'Management', 'Mathematics', 'Mechanical Engineering', 'Medical Science', 'Philosophy', 'Physics', 'Political Science and International Relations', 'Psychology', 'Public Administration', 'Sociology', 'Statistics', 'Zoology', 'Tamil Literature', 'English Literature', 'Other language literature']

export const ALL_NODES = PAPERS.flatMap((p) => p.nodes.map((n) => ({ ...n, paper: p.id })))
