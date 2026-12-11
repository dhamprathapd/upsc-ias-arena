// Memory shortcuts. Text is [English, Tamil].
//   TABLE_TRICKS[tableId] = { tip: how to remember the whole table, rows: { 'row key in English': shortcut for that fact } }
//   LESSON_TRICKS[lessonId] = shortcuts shown at the top of a lesson
// A row shortcut is shown in the revision table and after a wrong answer on that fact.

export const TABLE_TRICKS = {
  'pol-articles': {
    tip: ['Group the numbers: 14 to 18 equality, 19 to 22 freedom, 32 remedies. The three emergencies climb in steps: 352 nation, 356 State, 360 money.', 'எண்களைக் குழுவாக நினைவில் வையுங்கள்: 14 முதல் 18 சமத்துவம், 19 முதல் 22 சுதந்திரம், 32 தீர்வுகள். மூன்று அவசரநிலைகளும் படிப்படியாக ஏறும்: 352 நாடு, 356 மாநிலம், 360 நிதி.'],
    rows: {
      'Article 17': ['14, 15, 16, 17 and 18 are all equality. 17 bans untouchability; 18 bans titles.', '14, 15, 16, 17, 18 அனைத்தும் சமத்துவம். 17 தீண்டாமையைத் தடை செய்கிறது; 18 பட்டங்களைத் தடை செய்கிறது.'],
      'Article 21': ['21 is life and liberty; 21A, right beside it, is education.', '21 உயிரும் சுதந்திரமும்; அதன் அருகிலுள்ள 21A கல்வி.'],
      'Article 32': ['32 is the road to the Supreme Court. Ambedkar called it the heart and soul of the Constitution.', '32 உச்ச நீதிமன்றத்துக்கான வழி. அம்பேத்கர் இதை அரசியலமைப்பின் இதயமும் ஆன்மாவும் என்றார்.'],
      'Article 44': ['44: two digits that look the same, one civil code for all.', '44: ஒரே மாதிரியான இரண்டு இலக்கங்கள்; அனைவருக்கும் ஒரே சிவில் சட்டம்.'],
      'Article 51A': ['51 is the last Directive Principle; 51A, added right after it, holds the duties.', '51 கடைசி நெறிமுறைக் கோட்பாடு; அதற்கு அடுத்துச் சேர்க்கப்பட்ட 51A-இல் கடமைகள் உள்ளன.'],
      'Article 72': ['72 the President pardons, 161 the Governor pardons.', '72 குடியரசுத் தலைவரின் மன்னிப்பு; 161 ஆளுநரின் மன்னிப்பு.'],
      'Article 110': ['Money first, then the Budget: 110 Money Bill, 112 Budget.', 'முதலில் பணம், பிறகு வரவு செலவுத் திட்டம்: 110 பண மசோதா, 112 வரவு செலவுத் திட்டம்.'],
      'Article 280': ['Two money bodies sit side by side: 279A GST Council, 280 Finance Commission.', 'நிதி தொடர்பான இரு அமைப்புகள் அருகருகே: 279A GST மன்றம், 280 நிதி ஆணையம்.'],
      'Article 324': ['Elections fill Part XV, Articles 324 to 329. The first of them, 324, is the Election Commission.', 'தேர்தல்கள் பகுதி XV-இல், சட்டப்பிரிவுகள் 324 முதல் 329 வரை. அவற்றில் முதலாவதான 324 தேர்தல் ஆணையம்.'],
      'Article 368': ['Part XX has only one Article: 368, amendment.', 'பகுதி XX-இல் ஒரே ஒரு சட்டப்பிரிவுதான்: 368, திருத்தம்.'],
    },
  },
  'pol-sources': {
    tip: ['Think of what each country is known for: Britain has the oldest Parliament, the USA a Bill of Rights, Ireland gave the Directive Principles, the USSR stressed duties.', 'ஒவ்வொரு நாடும் எதற்குப் பெயர்பெற்றது என நினைவில் வையுங்கள்: பிரிட்டன் மிகப் பழமையான நாடாளுமன்றம், அமெரிக்கா உரிமைகள் சாசனம், அயர்லாந்து நெறிமுறைக் கோட்பாடுகள், சோவியத் ஒன்றியம் கடமைகள்.'],
    rows: {
      'Directive Principles of State Policy': ['D for Directive, D for Dublin, the capital of Ireland.', 'D என்பது Directive; D என்பது அயர்லாந்தின் தலைநகர் Dublin.'],
      'Concurrent List': ['C for Concurrent, C for Canberra, the capital of Australia.', 'C என்பது Concurrent; C என்பது ஆஸ்திரேலியாவின் தலைநகர் Canberra.'],
      'Procedure for amendment of the Constitution': ['A for Amendment, A for Africa (South Africa).', 'A என்பது Amendment; A என்பது Africa (தென்னாப்பிரிக்கா).'],
      'Federation with a strong Centre': ['A strong Centre came from Canada: both start with C.', 'வலுவான மைய அரசு (Centre) கனடாவிடமிருந்து (Canada): இரண்டும் C-இல் தொடங்குகின்றன.'],
      'Fundamental Duties': ['The Soviet constitution put duties to the State first.', 'சோவியத் அரசியலமைப்பு அரசுக்கான கடமைகளுக்கு முதலிடம் தந்தது.'],
    },
  },
  'pol-amend': {
    tip: ['Remember them in pairs: 42 and 44 (42 added, 44 undid), 73 and 74 (village, then town), 101 and 103 (GST, then EWS).', 'இணைகளாக நினைவில் வையுங்கள்: 42 மற்றும் 44 (42 சேர்த்தது, 44 நீக்கியது), 73 மற்றும் 74 (கிராமம், பிறகு நகரம்), 101 மற்றும் 103 (GST, பிறகு EWS).'],
    rows: {
      '42nd Amendment': ['The "mini-Constitution" of 1976 added three words to the Preamble: Socialist, Secular, Integrity.', '1976-இன் "சிறு அரசியலமைப்பு" முகவுரையில் மூன்று சொற்களைச் சேர்த்தது: சமதர்ம, சமயச்சார்பற்ற, ஒருமைப்பாடு.'],
      '44th Amendment': ['44 came to undo the excesses of 42, and took property out of the Fundamental Rights.', '42-இன் மிகைகளைச் சரிசெய்ய 44 வந்தது; சொத்துரிமையை அடிப்படை உரிமைகளிலிருந்து நீக்கியது.'],
      '73rd Amendment': ['73 villages, 74 towns: village first, then town.', '73 கிராமங்கள், 74 நகரங்கள்: முதலில் கிராமம், பிறகு நகரம்.'],
      '86th Amendment': ['86 put education into Article 21A for ages 6 to 14, and added the eleventh duty.', '86, 6 முதல் 14 வயதினருக்கான கல்வியைச் சட்டப்பிரிவு 21A-இல் சேர்த்தது; பதினொன்றாவது கடமையையும் சேர்த்தது.'],
      '101st Amendment': ['101 is GST, "one nation, one tax": 1-0-1.', '101 என்பது GST, "ஒரே நாடு, ஒரே வரி": 1-0-1.'],
      '103rd Amendment': ['The 10 inside 103 is the 10% for EWS.', '103-க்குள் இருக்கும் 10, EWS-க்கான 10% இடஒதுக்கீடு.'],
    },
  },
  'pol-sched': {
    tip: ['1 names of States, 7 the three lists, 8 languages, 10 defection, 11 villages, 12 towns.', '1 மாநிலங்களின் பெயர்கள், 7 மூன்று பட்டியல்கள், 8 மொழிகள், 10 கட்சித் தாவல், 11 கிராமங்கள், 12 நகரங்கள்.'],
    rows: {
      'Seventh Schedule': ['Seven is for lists: Union, State and Concurrent.', 'ஏழு என்றால் பட்டியல்கள்: மத்திய, மாநில, பொது.'],
      'Eighth Schedule': ['Eighth is languages: 22 of them today.', 'எட்டாவது மொழிகள்: இன்று 22 மொழிகள்.'],
      'Tenth Schedule': ['Tenth is anti-defection, added in 1985 by the 52nd Amendment.', 'பத்தாவது கட்சித் தாவல் தடை; 1985-இல் 52-வது திருத்தத்தால் சேர்க்கப்பட்டது.'],
      'Eleventh Schedule': ['11 goes with Panchayats and 29 subjects; 12 goes with Municipalities and 18 subjects.', '11 என்றால் பஞ்சாயத்துகள், 29 பொருள்கள்; 12 என்றால் நகராட்சிகள், 18 பொருள்கள்.'],
    },
  },
  'his-years': {
    tip: ['Build the timeline in pairs: 1757 Plassey and 1764 Buxar; 1919 Jallianwala and 1920 Non-Cooperation; 1930 Dandi and 1932 Poona Pact; 1942 Quit India and 1946 Cabinet Mission.', 'காலவரிசையை இணைகளாக அமையுங்கள்: 1757 பிளாசி, 1764 பக்சார்; 1919 ஜாலியன்வாலா, 1920 ஒத்துழையாமை; 1930 தண்டி, 1932 பூனா ஒப்பந்தம்; 1942 வெள்ளையனே வெளியேறு, 1946 அமைச்சரவைத் தூதுக்குழு.'],
    rows: {
      'Battle of Plassey': ['Plassey (1757) planted British rule; Buxar (1764) confirmed it.', 'பிளாசி (1757) ஆங்கிலேயர் ஆட்சியை நிறுவியது; பக்சார் (1764) அதை உறுதிப்படுத்தியது.'],
      'Formation of the Indian National Congress': ['1885: the Congress was born 28 years after the revolt of 1857.', '1885: 1857 கிளர்ச்சிக்கு 28 ஆண்டுகளுக்குப் பின் காங்கிரஸ் பிறந்தது.'],
      'Jallianwala Bagh massacre': ['1919: the Rowlatt Act and Jallianwala Bagh fall in the same year.', '1919: ரௌலட் சட்டமும் ஜாலியன்வாலா பாக்கும் ஒரே ஆண்டில்.'],
      'Dandi March': ['1930: the walk to Dandi to make salt began Civil Disobedience.', '1930: உப்புக் காய்ச்ச தண்டிக்கு நடந்த யாத்திரை சட்டமறுப்பு இயக்கத்தைத் தொடங்கியது.'],
      'Quit India Movement': ['1942: "Do or die", launched on 8 August.', '1942: "செய் அல்லது செத்து மடி", ஆகஸ்ட் 8 அன்று தொடங்கியது.'],
    },
  },
  'his-gov': {
    tip: ['One word for each name: Cornwallis Permanent, Wellesley Subsidiary, Dalhousie Lapse, Bentinck Sati, Lytton Press, Ripon Ilbert, Curzon Bengal.', 'ஒவ்வொரு பெயருக்கும் ஒரு சொல்: காரன்வாலிஸ் நிரந்தரம், வெல்லெஸ்லி துணைப்படை, டல்ஹௌசி வாரிசு இழப்பு, பெண்டிங்க் சதி, லிட்டன் பத்திரிகை, ரிப்பன் இல்பர்ட், கர்சன் வங்கம்.'],
    rows: {
      'Permanent Settlement': ['Cornwallis fixed the land revenue for good in 1793.', 'காரன்வாலிஸ் 1793-இல் நிலவரியை நிரந்தரமாக நிர்ணயித்தார்.'],
      'Doctrine of Lapse': ['No natural heir? The State "lapsed" to the Company under Dalhousie.', 'இயற்கை வாரிசு இல்லையா? டல்ஹௌசியின் கீழ் அந்த அரசு கம்பெனியிடம் சென்றது.'],
      'Abolition of Sati': ['Bentinck banned sati in 1829, with Raja Ram Mohan Roy pressing for it.', 'ராஜா ராம்மோகன் ராயின் வலியுறுத்தலுடன், பெண்டிங்க் 1829-இல் சதியைத் தடை செய்தார்.'],
      'Ilbert Bill': ['Ripon the reformer: the Ilbert Bill and local self-government.', 'சீர்திருத்தவாதி ரிப்பன்: இல்பர்ட் மசோதாவும் உள்ளாட்சியும்.'],
      'Partition of Bengal': ['Curzon cut Bengal in two in 1905.', 'கர்சன் 1905-இல் வங்கத்தை இரண்டாகப் பிரித்தார்.'],
    },
  },
  'his-reform': {
    tip: ['Tie each movement to its place: Brahmo in Bengal, Satyashodhak in Maharashtra, Self-Respect in Tamil Nadu, Aligarh in the north.', 'ஒவ்வொரு இயக்கத்தையும் அதன் இடத்துடன் இணையுங்கள்: பிரம்ம சமாஜம் வங்கம், சத்யசோதக் மகாராஷ்டிரா, சுயமரியாதை தமிழ்நாடு, அலிகார் வட இந்தியா.'],
    rows: {
      'Arya Samaj': ['Arya Samaj, 1875: "Go back to the Vedas".', 'ஆரிய சமாஜம், 1875: "வேதங்களுக்குத் திரும்புங்கள்".'],
      'Ramakrishna Mission': ['Vivekananda named the mission (1897) after his teacher Ramakrishna.', 'விவேகானந்தர் தம் குரு ராமகிருஷ்ணரின் பெயரை மிஷனுக்கு (1897) வைத்தார்.'],
      'Satyashodhak Samaj': ['Satyashodhak means "seeker of truth": Phule, 1873.', 'சத்யசோதக் என்றால் "உண்மையைத் தேடுபவர்": பூலே, 1873.'],
      'Self-Respect Movement': ['Self-Respect Movement, 1925: Periyar in Tamil Nadu.', 'சுயமரியாதை இயக்கம், 1925: தமிழ்நாட்டில் பெரியார்.'],
      'Servants of India Society': ['Gokhale, whom Gandhi called his political guru, founded it in 1905.', 'காந்தி தம் அரசியல் குரு என்று அழைத்த கோகலே 1905-இல் இதை நிறுவினார்.'],
    },
  },
  'his-culture': {
    tip: ['Put each writer in a court: Kautilya with Chandragupta Maurya, Megasthenes visiting that court, Banabhatta with Harsha, Abul Fazl with Akbar.', 'ஒவ்வொரு எழுத்தாளரையும் ஓர் அரசவையில் வையுங்கள்: சந்திரகுப்த மௌரியருடன் கௌடில்யர், அதே அரசவைக்கு வந்த மெகஸ்தனிஸ், ஹர்ஷருடன் பாணபட்டர், அக்பருடன் அபுல் பசல்.'],
    rows: {
      'Arthashastra': ['Artha means wealth and statecraft. Kautilya (Chanakya) was Chandragupta Maurya\'s minister.', 'அர்த்தம் என்றால் செல்வமும் அரசியலும். கௌடில்யர் (சாணக்கியர்) சந்திரகுப்த மௌரியரின் அமைச்சர்.'],
      'Indica': ['Indica is a Greek\'s account of India: Megasthenes was the Greek ambassador.', 'இண்டிகா ஒரு கிரேக்கர் இந்தியாவைப் பற்றி எழுதிய குறிப்பு: மெகஸ்தனிஸ் கிரேக்கத் தூதர்.'],
      'Rajatarangini': ['"River of kings": Kalhana\'s history of Kashmir.', '"அரசர்களின் ஆறு": கல்ஹணர் எழுதிய காஷ்மீர் வரலாறு.'],
      'Tirukkural': ['1,330 couplets in three parts: virtue, wealth and love.', 'அறம், பொருள், இன்பம் என மூன்று பால்களில் 1,330 குறள்கள்.'],
      'Silappadikaram': ['The story of the anklet (silambu): Kannagi and Kovalan.', 'சிலம்பின் கதை: கண்ணகியும் கோவலனும்.'],
    },
  },
  'geo-rivers': {
    tip: ['Himalayan rivers begin at glaciers. Peninsular rivers begin at hills and springs: Godavari near Nashik, Krishna at Mahabaleshwar, Kaveri at Talakaveri, Narmada at Amarkantak.', 'இமயமலை நதிகள் பனியாறுகளில் தொடங்குகின்றன. தீபகற்ப நதிகள் மலைகளிலும் ஊற்றுகளிலும் தொடங்குகின்றன: கோதாவரி நாசிக் அருகே, கிருஷ்ணா மகாபலேஸ்வரில், காவிரி தலைக்காவிரியில், நர்மதை அமர்கண்டக்கில்.'],
    rows: {
      'Ganga': ['Ganga from Gangotri, Yamuna from Yamunotri: the names match.', 'கங்கை கங்கோத்ரியில், யமுனை யமுனோத்ரியில்: பெயர்களே பொருந்துகின்றன.'],
      'Kaveri': ['Talakaveri means "head of the Kaveri".', 'தலைக்காவிரி என்றால் "காவிரியின் தலை".'],
      'Narmada': ['Narmada rises at Amarkantak and flows west to the Arabian Sea, as the Tapi does.', 'நர்மதை அமர்கண்டக்கில் தோன்றி, தபதியைப் போல மேற்கே அரபிக்கடலை நோக்கிப் பாய்கிறது.'],
      'Godavari': ['Godavari, the "Dakshin Ganga", begins near Nashik.', '"தட்சிண கங்கை" எனப்படும் கோதாவரி நாசிக் அருகே தொடங்குகிறது.'],
    },
  },
  'geo-passes': {
    tip: ['Walk west to east along the Himalaya: Khardung La in Ladakh, Shipki La in Himachal, Lipulekh in Uttarakhand, Nathu La in Sikkim, Bomdi La in Arunachal.', 'இமயமலையில் மேற்கிலிருந்து கிழக்காக: லடாக்கில் கார்துங் லா, இமாச்சலில் ஷிப்கி லா, உத்தராகண்டில் லிபுலேக், சிக்கிமில் நாது லா, அருணாச்சலில் போம்டி லா.'],
    rows: {
      'Shipki La': ['The Sutlej enters India near Shipki La in Himachal Pradesh.', 'சட்லெஜ் நதி இமாச்சலப் பிரதேசத்தில் ஷிப்கி லா அருகே இந்தியாவுக்குள் நுழைகிறது.'],
      'Lipulekh': ['Lipulekh is on the Kailash Mansarovar route from Uttarakhand.', 'லிபுலேக் உத்தராகண்டிலிருந்து கைலாஷ் மானசரோவர் செல்லும் வழியில் உள்ளது.'],
      'Palghat Gap': ['The Palghat (Palakkad) Gap is the break in the Western Ghats between Kerala and Tamil Nadu.', 'பாலக்காட்டுக் கணவாய் கேரளாவுக்கும் தமிழ்நாட்டுக்கும் இடையே மேற்குத் தொடர்ச்சி மலையில் உள்ள இடைவெளி.'],
    },
  },
  'geo-atmos': {
    tip: ['From the ground up: Tropo, Strato, Meso, then the ionosphere. Weather is lowest, ozone next, meteors burn above that, radio waves bounce highest.', 'தரையிலிருந்து மேலே: ட்ரோபோ, ஸ்ட்ரேட்டோ, மீசோ, பிறகு அயனிமண்டலம். வானிலை மிகக் கீழே, அடுத்து ஓசோன், அதற்கு மேல் விண்கற்கள் எரிகின்றன, மிக மேலே வானொலி அலைகள் எதிரொலிக்கின்றன.'],
    rows: {},
  },
  'eco-bodies': {
    tip: ['One regulator, one job: RBI money, SEBI shares, IRDAI insurance, PFRDA pensions, NABARD farm credit.', 'ஒரு ஒழுங்குமுறை அமைப்பு, ஒரு பணி: RBI பணம், SEBI பங்குகள், IRDAI காப்பீடு, PFRDA ஓய்வூதியம், NABARD வேளாண் கடன்.'],
    rows: {
      'Regulation of insurance': ['I for IRDAI, I for insurance.', 'I என்பது IRDAI; I என்பது Insurance (காப்பீடு).'],
      'Regulation of pension funds': ['P for PFRDA, P for pension.', 'P என்பது PFRDA; P என்பது Pension (ஓய்வூதியம்).'],
      'Refinance for agriculture and rural credit': ['In NABARD, the A and R stand for Agriculture and Rural.', 'NABARD-இல் A, R என்பவை Agriculture (வேளாண்மை), Rural (ஊரகம்).'],
    },
  },
  'eco-terms': {
    tip: ['Repo: banks borrow from RBI. Reverse repo: RBI borrows from banks. CRR is cash kept with RBI; SLR is safe assets the bank keeps itself.', 'ரெப்போ: வங்கிகள் RBI-யிடம் கடன் பெறுகின்றன. ரிவர்ஸ் ரெப்போ: RBI வங்கிகளிடம் கடன் பெறுகிறது. CRR என்பது RBI-யிடம் வைக்கும் ரொக்கம்; SLR என்பது வங்கி தானே வைத்திருக்கும் பாதுகாப்பான சொத்துகள்.'],
    rows: {
      'Cash Reserve Ratio (CRR)': ['C for cash, kept with RBI.', 'C என்பது Cash (ரொக்கம்); RBI-யிடம் வைக்கப்படுகிறது.'],
      'Statutory Liquidity Ratio (SLR)': ['L for liquid assets, such as gold and government securities, kept by the bank.', 'L என்பது Liquid (நீர்மை) சொத்துகள்: தங்கம், அரசுப் பத்திரங்கள்; வங்கியே வைத்திருக்கும்.'],
      'Fiscal deficit': ['The fiscal deficit is what the government has to borrow in the year.', 'நிதிப் பற்றாக்குறை என்பது அந்த ஆண்டில் அரசு கடன் வாங்க வேண்டிய தொகை.'],
    },
  },
  'eco-years': {
    tip: ['A ladder of years: 1935 RBI, 1951 first Plan, 1969 banks nationalised, 1982 NABARD, 1991 reforms, 2015 NITI Aayog, 2017 GST.', 'ஆண்டுகளின் ஏணி: 1935 RBI, 1951 முதல் திட்டம், 1969 வங்கிகள் தேசியமயம், 1982 நபார்டு, 1991 சீர்திருத்தங்கள், 2015 நிதி ஆயோக், 2017 GST.'],
    rows: {
      'Nationalisation of 14 major banks': ['1969: 14 banks nationalised; 6 more followed in 1980.', '1969: 14 வங்கிகள் தேசியமயம்; 1980-இல் மேலும் 6.'],
      'Start of economic liberalisation reforms': ['1991 is the year of LPG: Liberalisation, Privatisation, Globalisation.', '1991 என்பது LPG ஆண்டு: தாராளமயம், தனியார்மயம், உலகமயம்.'],
      'Roll-out of GST': ['GST began on 1 July 2017.', 'GST 2017 ஜூலை 1 அன்று தொடங்கியது.'],
    },
  },
  'env-conv': {
    tip: ['Name to topic: Ramsar wetlands, Montreal ozone, Kyoto greenhouse gases, CITES trade in species, Basel waste, Stockholm chemicals, Minamata mercury.', 'பெயரும் பொருளும்: ராம்சார் ஈரநிலங்கள், மாண்ட்ரியல் ஓசோன், கியோட்டோ பசுமை இல்ல வாயுக்கள், CITES உயிரின வர்த்தகம், பேசல் கழிவுகள், ஸ்டாக்ஹோம் வேதிப்பொருட்கள், மினமாட்டா பாதரசம்.'],
    rows: {
      'Ramsar Convention': ['Ramsar is a city in Iran where the wetlands convention was signed in 1971.', 'ராம்சார் ஈரானில் உள்ள நகரம்; ஈரநில உடன்படிக்கை அங்கு 1971-இல் கையெழுத்தானது.'],
      'Montreal Protocol': ['Montreal mends the ozone layer (1987).', 'மாண்ட்ரியல் ஓசோன் படலத்தைக் காக்கிறது (1987).'],
      'CITES': ['The T in CITES is for trade.', 'CITES-இல் உள்ள T, Trade (வர்த்தகம்) என்பதைக் குறிக்கிறது.'],
      'Minamata Convention': ['Minamata is the Japanese town that was poisoned by mercury.', 'மினமாட்டா பாதரச நச்சால் பாதிக்கப்பட்ட ஜப்பானிய நகரம்.'],
    },
  },
  'env-parks': {
    tip: ['Park and its star: Kaziranga the one-horned rhino, Gir the Asiatic lion, Sundarbans the mangrove tiger, Corbett the first national park.', 'பூங்காவும் அதன் சிறப்பும்: காசிரங்கா ஒற்றைக்கொம்பு காண்டாமிருகம், கிர் ஆசியச் சிங்கம், சுந்தரவனம் சதுப்புநிலப் புலி, கார்பெட் முதல் தேசியப் பூங்கா.'],
    rows: {
      'Kaziranga National Park': ['Kaziranga: the one-horned rhino, beside the Brahmaputra in Assam.', 'காசிரங்கா: ஒற்றைக்கொம்பு காண்டாமிருகம்; அசாமில் பிரம்மபுத்திரா அருகே.'],
      'Gir National Park': ['Gir in Gujarat is the only home of the Asiatic lion.', 'குஜராத்தின் கிர், ஆசியச் சிங்கத்தின் ஒரே வாழிடம்.'],
      'Jim Corbett National Park': ['Corbett (1936) is India\'s first national park.', 'கார்பெட் (1936) இந்தியாவின் முதல் தேசியப் பூங்கா.'],
      'Mudumalai Tiger Reserve': ['Mudumalai lies in the Nilgiris of Tamil Nadu.', 'முதுமலை தமிழ்நாட்டின் நீலகிரியில் உள்ளது.'],
    },
  },
  'sci-vit': {
    tip: ['A eyes, B1 nerves, C gums, D bones, K clotting. Iodine for the thyroid, iron for the blood.', 'A கண்கள், B1 நரம்புகள், C ஈறுகள், D எலும்புகள், K இரத்தம் உறைதல். தைராய்டுக்கு அயோடின், இரத்தத்துக்கு இரும்பு.'],
    rows: {
      'Vitamin B1': ['B1 and Beriberi both start with B.', 'B1, Beriberi (பெரிபெரி) இரண்டும் B-இல் தொடங்குகின்றன.'],
      'Vitamin C': ['Citrus fruits give vitamin C and prevent scurvy.', 'புளிப்புப் பழங்கள் வைட்டமின் C தருகின்றன; ஸ்கர்வியைத் தடுக்கின்றன.'],
      'Vitamin D': ['D is the sunlight vitamin; without it bones bend.', 'D சூரிய ஒளி வைட்டமின்; அது இல்லையெனில் எலும்புகள் வளைகின்றன.'],
      'Vitamin K': ['K comes from "Koagulation", the German word for clotting.', 'K என்பது உறைதலைக் குறிக்கும் ஜெர்மன் சொல்லான "Koagulation" என்பதிலிருந்து வந்தது.'],
    },
  },
  'sci-space': {
    tip: ['Pokhran-I in 1974, Aryabhata in 1975, Pokhran-II in 1998. Chandrayaan 1, 2 and 3 in 2008, 2019 and 2023, with Mangalyaan in 2013 between the first two.', '1974 பொக்ரான்-I, 1975 ஆர்யபட்டா, 1998 பொக்ரான்-II. சந்திரயான் 1, 2, 3 முறையே 2008, 2019, 2023; முதல் இரண்டுக்கும் இடையே 2013-இல் மங்கள்யான்.'],
    rows: {
      'Pokhran-I nuclear test': ['1974: "Smiling Buddha", India\'s first nuclear test.', '1974: "சிரிக்கும் புத்தர்", இந்தியாவின் முதல் அணு சோதனை.'],
      'Launch of the Mars Orbiter Mission (Mangalyaan)': ['Launched in 2013, Mangalyaan reached Mars orbit in 2014 on the first attempt.', '2013-இல் ஏவப்பட்ட மங்கள்யான், 2014-இல் முதல் முயற்சியிலேயே செவ்வாய்ச் சுற்றுப்பாதையை அடைந்தது.'],
      'Chandrayaan-3 landing on the Moon': ['23 August 2023, near the Moon\'s south pole. The date is now National Space Day.', '2023 ஆகஸ்ட் 23, நிலவின் தென் துருவம் அருகே. அந்த நாள் இப்போது தேசிய விண்வெளி நாள்.'],
    },
  },
  'sci-tech': {
    tip: ['Fission splits, fusion joins. Blockchain is a shared ledger. CRISPR cuts and edits genes.', 'பிளவு பிரிக்கிறது, இணைவு சேர்க்கிறது. பிளாக்செயின் பகிரப்பட்ட பேரேடு. CRISPR மரபணுக்களை வெட்டித் திருத்துகிறது.'],
    rows: {
      'Nuclear fission': ['Fission is splitting (a fissure is a crack). Today\'s nuclear power plants use it.', 'Fission என்றால் பிளத்தல். இன்றைய அணுமின் நிலையங்கள் இதைப் பயன்படுத்துகின்றன.'],
      'Nuclear fusion': ['Fusion is joining (to fuse is to join). It powers the Sun.', 'Fusion என்றால் இணைதல். சூரியனின் ஆற்றல் இதிலிருந்தே வருகிறது.'],
      'NavIC': ['NavIC stands for Navigation with Indian Constellation.', 'NavIC என்பதன் விரிவு: Navigation with Indian Constellation.'],
    },
  },
  'eth-thinkers': {
    tip: ['One idea for each: Kant duty, Bentham happiness, Rawls fairness, Aristotle balance, Gandhi trusteeship, the Gita selfless action, the Buddha the middle path.', 'ஒவ்வொருவருக்கும் ஒரு கருத்து: கான்ட் கடமை, பெந்தாம் மகிழ்ச்சி, ரால்ஸ் நியாயம், அரிஸ்டாட்டில் சமநிலை, காந்தி அறங்காவலர் கொள்கை, கீதை பலன் கருதாச் செயல், புத்தர் நடுவழி.'],
    rows: {
      'Categorical imperative': ['Kant: act only on a rule you would want everyone to follow.', 'கான்ட்: அனைவரும் பின்பற்ற வேண்டும் என நீங்கள் விரும்பும் விதிப்படி மட்டுமே செயல்படுங்கள்.'],
      'Veil of ignorance': ['Rawls: choose the rules without knowing your own place in society.', 'ரால்ஸ்: சமூகத்தில் உங்கள் இடம் எது என்று தெரியாத நிலையில் விதிகளைத் தேர்ந்தெடுங்கள்.'],
      'Golden mean': ['Aristotle: virtue lies between two extremes.', 'அரிஸ்டாட்டில்: நற்பண்பு இரு எல்லைகளுக்கு நடுவில் உள்ளது.'],
    },
  },
  'pol-parts': {
    tip: ['III rights, IV directives and IVA duties come one after another. IX villages, IXA towns. XV elections, XVIII emergency, XX amendment.', 'III உரிமைகள், IV நெறிமுறைகள், IVA கடமைகள் அடுத்தடுத்து வருகின்றன. IX கிராமங்கள், IXA நகரங்கள். XV தேர்தல்கள், XVIII அவசரநிலை, XX திருத்தம்.'],
    rows: {
      'Part III': ['Part III is called the Magna Carta of India.', 'பகுதி III இந்தியாவின் மகா சாசனம் (Magna Carta) எனப்படுகிறது.'],
      'Part IVA': ['Part IV directs the State; Part IVA directs the citizen.', 'பகுதி IV அரசுக்கு வழிகாட்டுகிறது; பகுதி IVA குடிமகனுக்கு வழிகாட்டுகிறது.'],
      'Part XX': ['Part XX has a single Article: 368.', 'பகுதி XX-இல் ஒரே ஒரு சட்டப்பிரிவு: 368.'],
    },
  },
  'pol-writs': {
    tip: ['Use the Latin meanings: Habeas Corpus "have the body", Mandamus "we command", Certiorari "to be certified", Quo Warranto "by what authority".', 'லத்தீன் பொருள்களைப் பயன்படுத்துங்கள்: Habeas Corpus "உடலைக் கொண்டு வா", Mandamus "நாங்கள் கட்டளையிடுகிறோம்", Certiorari "சான்றளிக்கப்பட", Quo Warranto "எந்த அதிகாரத்தால்".'],
    rows: {
      'Prohibition': ['Prohibition comes before the lower court decides; Certiorari comes after.', 'தடை ஆணை கீழ் நீதிமன்றம் தீர்ப்பளிக்கும் முன் வருகிறது; Certiorari தீர்ப்புக்குப் பின் வருகிறது.'],
      'Certiorari': ['Certiorari comes after the decision and quashes it; Prohibition comes before.', 'Certiorari தீர்ப்புக்குப் பின் வந்து அதை ரத்து செய்கிறது; தடை ஆணை அதற்கு முன் வருகிறது.'],
      'Quo Warranto': ['"By what authority" do you hold this office?', '"எந்த அதிகாரத்தால்" இந்தப் பதவியை வகிக்கிறீர்கள்?'],
    },
  },
  'pol-bodies': {
    tip: ['Two law officers: 76 the Attorney General for the Union, 165 the Advocate General for a State. The commissions sit together: 338 SC, 338A ST, 338B Backward Classes.', 'இரு சட்ட அதிகாரிகள்: 76 மத்திய அரசின் அட்டர்னி ஜெனரல், 165 மாநிலத்தின் அட்வகேட் ஜெனரல். ஆணையங்கள் அடுத்தடுத்து: 338 பட்டியல் சாதியினர், 338A பட்டியல் பழங்குடியினர், 338B பிற்படுத்தப்பட்டோர்.'],
    rows: {
      'Article 148': ['148 is the CAG, the guardian of the public purse.', '148 என்பது CAG, பொது நிதியின் காவலர்.'],
      'Article 279A': ['279A the GST Council sits just before 280 the Finance Commission.', '279A GST மன்றம், 280 நிதி ஆணையத்துக்குச் சற்று முன் உள்ளது.'],
      'Article 315': ['315 is the UPSC itself, with the State Public Service Commissions.', '315 என்பது UPSC-யும் மாநிலப் பணியாளர் தேர்வாணையங்களும்.'],
    },
  },
  'pol-cases': {
    tip: ['The amendment cases in order: Golaknath 1967 (rights cannot be amended), Kesavananda 1973 (they can, but not the basic structure), Minerva Mills 1980 (the balance is part of it).', 'திருத்த வழக்குகள் வரிசையில்: கோலக்நாத் 1967 (உரிமைகளைத் திருத்த முடியாது), கேசவானந்த 1973 (திருத்தலாம்; அடிப்படைக் கட்டமைப்பை அல்ல), மினர்வா மில்ஸ் 1980 (சமநிலையும் அதன் பகுதி).'],
    rows: {
      'Kesavananda Bharati case (1973)': ['The largest Bench ever, 13 judges, decided it 7 to 6.', '13 நீதிபதிகள் கொண்ட மிகப்பெரிய அமர்வு, 7க்கு 6 என்ற பெரும்பான்மையில் தீர்ப்பளித்தது.'],
      'Maneka Gandhi case (1978)': ['A passport case that widened Article 21.', 'சட்டப்பிரிவு 21-ஐ விரிவுபடுத்திய கடவுச்சீட்டு வழக்கு.'],
      'Indra Sawhney case (1992)': ['Indra Sawhney is the Mandal case.', 'இந்திரா சாஹ்னி வழக்கே மண்டல் வழக்கு.'],
      'S.R. Bommai case (1994)': ['Bommai: a majority is tested on the floor of the House.', 'பொம்மை: பெரும்பான்மை சட்டமன்றத்தில் நிரூபிக்கப்பட வேண்டும்.'],
      'Puttaswamy case (2017)': ['Nine judges, all agreeing: privacy is part of Article 21.', 'ஒன்பது நீதிபதிகளும் ஒருமனதாக: தனியுரிமை சட்டப்பிரிவு 21-இன் பகுதி.'],
    },
  },
  'pol-ca': {
    tip: ['Sinha sat first, Prasad presided, Nehru set the aims, Ambedkar drafted, Rau advised, Patel chaired the committee on rights and minorities.', 'சின்ஹா முதலில் தலைமை தாங்கினார், பிரசாத் தலைவரானார், நேரு குறிக்கோள்களை முன்வைத்தார், அம்பேத்கர் வரைந்தார், ராவ் ஆலோசனை தந்தார், படேல் உரிமைகள் மற்றும் சிறுபான்மையினர் குழுவுக்குத் தலைமை தாங்கினார்.'],
    rows: {},
  },
  'pol-committees': {
    tip: ['Balwant Rai Mehta three tiers (1957), Ashok Mehta two tiers (1977), L.M. Singhvi constitutional status (1986).', 'பல்வந்த் ராய் மேத்தா மூன்றடுக்கு (1957), அசோக் மேத்தா ஈரடுக்கு (1977), எல்.எம். சிங்வி அரசியலமைப்பு அந்தஸ்து (1986).'],
    rows: {
      'Swaran Singh Committee': ['Swaran Singh, 1976: the duties that the 42nd Amendment then added.', 'ஸ்வரண் சிங், 1976: பின்னர் 42-வது திருத்தம் சேர்த்த கடமைகள்.'],
      'Fazl Ali Commission': ['Fazl Ali: States redrawn on the basis of language.', 'ஃபசல் அலி: மொழி அடிப்படையில் மாநிலங்கள் மறுவரையறை.'],
    },
  },
  'pol-age': {
    tip: ['Count upwards: 18 to vote, 21 for a Panchayat, 25 for the Lok Sabha, 30 for the Rajya Sabha, 35 for President.', 'ஏறுவரிசையில்: வாக்களிக்க 18, பஞ்சாயத்துக்கு 21, மக்களவைக்கு 25, மாநிலங்களவைக்கு 30, குடியரசுத் தலைவருக்கு 35.'],
    rows: {},
  },
  'pol-dpsp': {
    tip: ['39A legal aid, 40 Panchayats, 44 civil code, 48A environment, 50 separate the judiciary, 51 world peace: the list ends by looking outward.', '39A சட்ட உதவி, 40 பஞ்சாயத்துகள், 44 சிவில் சட்டம், 48A சுற்றுச்சூழல், 50 நீதித்துறையைப் பிரித்தல், 51 உலக அமைதி: பட்டியல் வெளியுலகை நோக்கி முடிகிறது.'],
    rows: {
      'Article 39A': ['39A, 43A and 48A were all added by the 42nd Amendment.', '39A, 43A, 48A மூன்றும் 42-வது திருத்தத்தால் சேர்க்கப்பட்டவை.'],
      'Article 45': ['45 now covers children below six; ages 6 to 14 moved to Article 21A.', '45 இப்போது ஆறு வயதுக்குட்பட்ட குழந்தைகளுக்கானது; 6 முதல் 14 வயது சட்டப்பிரிவு 21A-க்கு மாறியது.'],
      'Article 48A': ['48A asks the State to protect the environment; 51A(g) asks the citizen to do the same.', '48A சுற்றுச்சூழலைக் காக்குமாறு அரசைக் கேட்கிறது; 51A(g) அதையே குடிமகனிடம் கேட்கிறது.'],
    },
  },
}

export const LESSON_TRICKS = {
  'pol-01': [
    ['Three dates in order: first meeting 9 December 1946, adopted 26 November 1949, in force 26 January 1950.', 'மூன்று தேதிகள் வரிசையில்: முதல் கூட்டம் 1946 டிசம்பர் 9, ஏற்பு 1949 நவம்பர் 26, நடைமுறை 1950 ஜனவரி 26.'],
    ['2-11-18: the work took 2 years, 11 months and 18 days.', '2-11-18: இப்பணிக்கு 2 ஆண்டுகள், 11 மாதங்கள், 18 நாட்கள் ஆயின.'],
    ['Who did what: Sinha sat first, Prasad presided, Nehru set the aims, Ambedkar drafted, Rau advised.', 'யார் என்ன செய்தார்: சின்ஹா முதலில் தலைமை தாங்கினார், பிரசாத் தலைவரானார், நேரு குறிக்கோள்களை முன்வைத்தார், அம்பேத்கர் வரைந்தார், ராவ் ஆலோசனை தந்தார்.'],
  ],
  'pol-02': [
    ['The Preamble words in order, "SSSDR": Sovereign, Socialist, Secular, Democratic, Republic.', 'முகவுரைச் சொற்களின் வரிசை "SSSDR": Sovereign (இறையாண்மை), Socialist (சமதர்ம), Secular (சமயச்சார்பற்ற), Democratic (மக்களாட்சி), Republic (குடியரசு).'],
    ['The four goals in order, "JLEF": Justice, Liberty, Equality, Fraternity.', 'நான்கு குறிக்கோள்களின் வரிசை "JLEF": Justice (நீதி), Liberty (சுதந்திரம்), Equality (சமத்துவம்), Fraternity (சகோதரத்துவம்).'],
    ['The 42nd Amendment added three words: Socialist, Secular, Integrity.', '42-வது திருத்தம் மூன்று சொற்களைச் சேர்த்தது: சமதர்ம, சமயச்சார்பற்ற, ஒருமைப்பாடு.'],
  ],
  'pol-03': [
    ['Five ways to become a citizen, "BDRNI": Birth, Descent, Registration, Naturalisation, Incorporation of territory.', 'குடியுரிமை பெற ஐந்து வழிகள், "BDRNI": Birth (பிறப்பு), Descent (வம்சாவளி), Registration (பதிவு), Naturalisation (இயல்புரிமை), Incorporation (நிலப்பகுதி இணைப்பு).'],
    ['Three ways to lose it, "RTD": Renunciation, Termination, Deprivation.', 'குடியுரிமையை இழக்க மூன்று வழிகள், "RTD": Renunciation (துறத்தல்), Termination (முடிவுறுதல்), Deprivation (பறிக்கப்படுதல்).'],
    ['Article 3 needs only a simple majority, and the State\'s opinion does not bind Parliament.', 'சட்டப்பிரிவு 3-க்குச் சாதாரணப் பெரும்பான்மை போதும்; மாநிலத்தின் கருத்து நாடாளுமன்றத்தைக் கட்டுப்படுத்தாது.'],
  ],
  'pol-04': [
    ['Six groups by Article number: 14 to 18, 19 to 22, 23 and 24, 25 to 28, 29 and 30, then 32.', 'சட்டப்பிரிவு எண்படி ஆறு தொகுதிகள்: 14 முதல் 18, 19 முதல் 22, 23 மற்றும் 24, 25 முதல் 28, 29 மற்றும் 30, பிறகு 32.'],
    ['Only for citizens: 15, 16, 19, 29, 30.', 'குடிமக்களுக்கு மட்டும்: 15, 16, 19, 29, 30.'],
    ['Never suspended, even in an emergency: 20 and 21.', 'அவசரநிலையிலும் நிறுத்தப்படாதவை: 20 மற்றும் 21.'],
    ['Five writs: Habeas Corpus, Mandamus, Prohibition, Certiorari, Quo Warranto.', 'ஐந்து நீதிப்பேராணைகள்: Habeas Corpus, Mandamus, Prohibition, Certiorari, Quo Warranto.'],
  ],
  'pol-05': [
    ['Three Parts in a row: III rights, IV directives, IVA duties.', 'அடுத்தடுத்த மூன்று பகுதிகள்: III உரிமைகள், IV நெறிமுறைகள், IVA கடமைகள்.'],
    ['42 added the ten duties; 86 added the eleventh.', '42 பத்துக் கடமைகளைச் சேர்த்தது; 86 பதினொன்றாவதைச் சேர்த்தது.'],
    ['Rights can be enforced in court; directives and duties cannot.', 'உரிமைகளை நீதிமன்றத்தில் நிலைநாட்டலாம்; நெறிமுறைகளையும் கடமைகளையும் நிலைநாட்ட முடியாது.'],
  ],
  'pol-06': [
    ['President: only elected members vote, and State Assemblies take part. Vice-President: all members of Parliament vote, and State Assemblies do not.', 'குடியரசுத் தலைவர்: தேர்ந்தெடுக்கப்பட்ட உறுப்பினர்கள் மட்டும் வாக்களிப்பர்; மாநிலச் சட்டமன்றங்கள் பங்கேற்கும். துணைக் குடியரசுத் தலைவர்: நாடாளுமன்றத்தின் அனைத்து உறுப்பினர்களும் வாக்களிப்பர்; மாநிலச் சட்டமன்றங்கள் பங்கேற்காது.'],
    ['Three vetoes: absolute says no, suspensive sends the Bill back, pocket keeps it without deciding.', 'மூன்று தடுப்பதிகாரங்கள்: முழுமையானது மறுக்கிறது, நிறுத்திவைப்பது மசோதாவைத் திருப்பி அனுப்புகிறது, பாக்கெட் முடிவெடுக்காமல் வைத்திருக்கிறது.'],
    ['Ordinances: 123 for the President, 213 for the Governor. The same digits in a different order.', 'அவசரச் சட்டங்கள்: குடியரசுத் தலைவருக்கு 123, ஆளுநருக்கு 213. அதே இலக்கங்கள், வரிசை மட்டும் வேறு.'],
  ],
  'pol-07': [
    ['74 advises, 75 appoints: aid and advice first, then appointment and responsibility.', '74 ஆலோசனை, 75 நியமனம்: முதலில் உதவியும் ஆலோசனையும், பிறகு நியமனமும் பொறுப்பும்.'],
    ['15% is the limit on the size of the Council of Ministers (91st Amendment).', 'அமைச்சரவையின் அளவுக்கு 15% வரம்பு (91-வது திருத்தம்).'],
    ['Six months: the time a minister has to become a member of Parliament.', 'ஆறு மாதங்கள்: ஓர் அமைச்சர் நாடாளுமன்ற உறுப்பினராவதற்கான கால அவகாசம்.'],
  ],
  'pol-08': [
    ['Ages: 25 for the Lok Sabha, 30 for the Rajya Sabha.', 'வயது: மக்களவைக்கு 25, மாநிலங்களவைக்கு 30.'],
    ['Money Bill: it starts only in the Lok Sabha, the Speaker certifies it, and the Rajya Sabha has 14 days.', 'பண மசோதா: மக்களவையில் மட்டுமே தொடங்கும்; அவைத்தலைவர் சான்றளிப்பார்; மாநிலங்களவைக்கு 14 நாட்கள்.'],
    ['No joint sitting for Money Bills or Constitution Amendment Bills.', 'பண மசோதாக்களுக்கும் அரசியலமைப்புத் திருத்த மசோதாக்களுக்கும் கூட்டுக் கூட்டம் இல்லை.'],
  ],
  'pol-09': [
    ['Retirement: 65 in the Supreme Court, 62 in a High Court.', 'ஓய்வு வயது: உச்ச நீதிமன்றத்தில் 65, உயர் நீதிமன்றத்தில் 62.'],
    ['131 original, 143 advisory, 32 writs.', '131 முதலேற்பு, 143 ஆலோசனை, 32 நீதிப்பேராணைகள்.'],
    ['A judge is removed only for proved misbehaviour or incapacity, by a special majority of both Houses.', 'நிரூபிக்கப்பட்ட தவறான நடத்தை அல்லது திறனின்மைக்காக மட்டுமே, இரு அவைகளின் சிறப்புப் பெரும்பான்மையால் ஒரு நீதிபதி நீக்கப்படுவார்.'],
  ],
  'pol-10': [
    ['The Governor mirrors the President: 155 appointment, 213 ordinance, 200 Bills, 161 pardon.', 'ஆளுநர் குடியரசுத் தலைவரின் பிரதிபலிப்பு: 155 நியமனம், 213 அவசரச் சட்டம், 200 மசோதாக்கள், 161 மன்னிப்பு.'],
    ['Six States with a Legislative Council: Andhra Pradesh, Bihar, Karnataka, Maharashtra, Telangana, Uttar Pradesh.', 'சட்ட மேலவை உள்ள ஆறு மாநிலங்கள்: ஆந்திரப் பிரதேசம், பீகார், கர்நாடகா, மகாராஷ்டிரா, தெலங்கானா, உத்தரப் பிரதேசம்.'],
  ],
  'pol-11': [
    ['Four ways Parliament enters the State List: 249 Rajya Sabha resolution, 250 emergency, 252 States ask, 253 treaties.', 'நாடாளுமன்றம் மாநிலப் பட்டியலில் நுழையும் நான்கு வழிகள்: 249 மாநிலங்களவைத் தீர்மானம், 250 அவசரநிலை, 252 மாநிலங்களின் வேண்டுகோள், 253 ஒப்பந்தங்கள்.'],
    ['Anything not in the three lists belongs to Parliament (Article 248).', 'மூன்று பட்டியல்களிலும் இல்லாதவை நாடாளுமன்றத்துக்கு உரியவை (சட்டப்பிரிவு 248).'],
  ],
  'pol-12': [
    ['352 nation, 356 State, 360 finance.', '352 நாடு, 356 மாநிலம், 360 நிதி.'],
    ['Approval by Parliament: one month for a national emergency, two months for President\'s rule and for a financial emergency.', 'நாடாளுமன்ற ஒப்புதல்: தேசிய அவசரநிலைக்கு ஒரு மாதம்; குடியரசுத் தலைவர் ஆட்சிக்கும் நிதி அவசரநிலைக்கும் இரண்டு மாதங்கள்.'],
    ['National emergency three times: 1962, 1971, 1975.', 'தேசிய அவசரநிலை மூன்று முறை: 1962, 1971, 1975.'],
  ],
  'pol-13': [
    ['73 goes with the Eleventh Schedule and 29 subjects; 74 goes with the Twelfth Schedule and 18 subjects.', '73 என்றால் பதினொன்றாம் அட்டவணை, 29 பொருள்கள்; 74 என்றால் பன்னிரண்டாம் அட்டவணை, 18 பொருள்கள்.'],
    ['Balwant Rai Mehta three tiers, Ashok Mehta two tiers.', 'பல்வந்த் ராய் மேத்தா மூன்றடுக்கு, அசோக் மேத்தா ஈரடுக்கு.'],
    ['Rajasthan was first: Nagaur, 1959.', 'முதலில் ராஜஸ்தான்: நாகௌர், 1959.'],
  ],
  'pol-14': [
    ['In the Constitution: Election Commission, CAG, UPSC, Finance Commission. Made by an Act: NHRC, CIC, Lokpal, CVC. Neither: NITI Aayog.', 'அரசியலமைப்பில் உள்ளவை: தேர்தல் ஆணையம், CAG, UPSC, நிதி ஆணையம். சட்டத்தால் உருவானவை: NHRC, CIC, லோக்பால், CVC. இரண்டும் அல்ல: நிதி ஆயோக்.'],
    ['338, 338A, 338B: Scheduled Castes, Scheduled Tribes, Backward Classes, in that order.', '338, 338A, 338B: பட்டியல் சாதியினர், பட்டியல் பழங்குடியினர், பிற்படுத்தப்பட்ட வகுப்பினர் என்ற வரிசையில்.'],
  ],
  'pol-15': [
    ['1967 Golaknath, 1973 Kesavananda, 1980 Minerva Mills: no amending of rights, then the basic structure, then the balance.', '1967 கோலக்நாத், 1973 கேசவானந்த, 1980 மினர்வா மில்ஸ்: உரிமைகளைத் திருத்த முடியாது, பிறகு அடிப்படைக் கட்டமைப்பு, பிறகு சமநிலை.'],
    ['An amendment Bill: either House, no prior permission of the President, no joint sitting, and the President must sign.', 'திருத்த மசோதா: எந்த அவையிலும் தொடங்கலாம், குடியரசுத் தலைவரின் முன் அனுமதி தேவையில்லை, கூட்டுக் கூட்டம் இல்லை, குடியரசுத் தலைவர் கையெழுத்திட்டே ஆக வேண்டும்.'],
  ],
}

// shortcut for one fact ("table#row"): the row's own shortcut if it has one, otherwise the table tip
export function trickFor(factKey, tables) {
  const [tid, i] = String(factKey).split('#')
  const tr = TABLE_TRICKS[tid]
  if (!tr) return null
  const t = tables.find((x) => x.id === tid)
  const rowKey = t && t.rows[i] ? t.rows[i][0] : ''
  return tr.rows[rowKey] || tr.tip
}
