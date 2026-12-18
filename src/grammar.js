// 鲸词 · 12 节英语语法核心课（讲解 / 例句 / 易错点 / 随堂测）
export const GRAMMAR = [
  {
    id: 'sentence', stage: '基础', title: '句子骨架', en: 'Five Sentence Patterns', minutes: 5,
    desc: '再长的句子，也逃不出这五个骨架。',
    intro: '英语句子再长，也逃不出五个基本句型。先找主语和谓语，再看谓语后面跟了什么，长难句就会立刻变短。',
    formula: 'S + V　|　S + V + O　|　S + V + P　|　S + V + IO + DO　|　S + V + O + OC',
    points: [
      { t: '主谓 S+V', d: '谓语是不及物动词，意思已经完整，后面不接宾语。The rain stopped.' },
      { t: '主谓宾 / 主系表 S+V+O / S+V+P', d: '及物动词后接宾语；be、look、sound、taste 等系动词后接表语。She reads books. / The soup tastes good.' },
      { t: '双宾 / 宾补 S+V+IO+DO / S+V+O+OC', d: 'give、tell、send 可带“人 + 物”两个宾语；make、call、keep 等后面可接宾语补足语。He gave me a map. / It made me angry.' },
    ],
    examples: [
      { en: 'The rain stopped at dawn.', zh: '雨在黎明时停了。' },
      { en: 'Her words made me calm.', zh: '她的话让我平静下来。' },
      { en: 'He offered the stranger a map.', zh: '他给了陌生人一张地图。' },
    ],
    trap: '宾语和宾补之间有逻辑上的主谓关系：We call him Tom. 中 him 是宾语，Tom 是宾补；删掉 Tom，句意就不完整。',
    quiz: [
      { q: '以下哪句是“主谓宾”结构？', options: ['The baby slept.', 'She is a doctor.', 'I bought a book.', 'He became famous.'], a: 2, why: 'bought 是及物动词，a book 是它的宾语。其余分别是主谓、主系表、主系表。' },
      { q: '选出“主系表”结构的一句。', options: ['The wind blew.', 'He gave me a pen.', 'The soup tastes good.', 'We made him captain.'], a: 2, why: 'tastes 是表示感官的系动词，good 是表语。' },
      { q: 'They elected her president. 中 her 是什么成分？', options: ['主语', '宾语', '表语', '定语'], a: 1, why: 'her 是 elected 的宾语，president 是宾语补足语。' },
    ],
  },
  {
    id: 'nouns', stage: '基础', title: '名词、冠词与主谓一致', en: 'Nouns, Articles & Agreement', minutes: 6,
    desc: 'a 还是 the？动词加 s 还是不加？',
    intro: '名词决定用 a 还是 the、谓语用单数还是复数。这一课把三个常考的小规则一次理顺。',
    formula: 'a/an + 单数可数　|　the + 特指　|　主语单复数决定谓语',
    points: [
      { t: '可数名词与不可数名词', d: 'advice、information、news、equipment 是不可数名词，不能加 a/an 或词尾 -s，可用 a piece of 计量。' },
      { t: 'a / an / the / 零冠词', d: '首次提到某个可数名词用 a/an；双方都知道的特指用 the；表示泛指或抽象概念时常用零冠词。' },
      { t: '主谓一致', d: 'each、every、either、neither 作主语谓语用单数；with、together with 等插入语不影响主语单复数；people、police 作复数。' },
    ],
    examples: [
      { en: 'A piece of advice can change a life.', zh: '一句建议可能改变一生。' },
      { en: 'The news was a shock to everyone.', zh: '这个消息让所有人都很震惊。' },
      { en: 'Each student has a card.', zh: '每个学生都有一张卡。' },
    ],
    trap: 'The number of students is rising.（……的数量，谓语用单数）和 A number of students are coming.（许多学生，谓语用复数）不一样。',
    quiz: [
      { q: 'There is not much ______ in this report.', options: ['informations', 'information', 'an information', 'informations of'], a: 1, why: 'information 是不可数名词，没有复数形式，也不能直接加 an。' },
      { q: 'The teacher, together with her students, ______ visiting the museum.', options: ['is', 'are', 'were', 'have been'], a: 0, why: 'together with 是插入语，真正的施事主语是 The teacher，谓语用单数。' },
      { q: '______ number of people were waiting outside.', options: ['The', 'A', 'An', '／'], a: 1, why: 'a number of 表示“许多”，谓语用复数；the number of 表示“……的数量”，谓语用单数。' },
    ],
  },
  {
    id: 'present', stage: '时态', title: '一般时态', en: 'Simple Present, Past & Future', minutes: 6,
    desc: '现在、过去、将来：先站稳三块地基。',
    intro: '一般时态描述的是“事实、习惯或一次发生”。先把这三块地基踩稳，再进行时和完成时就有了参照。',
    formula: 'do / does　|　did　|　will do / be going to do',
    points: [
      { t: '一般现在时', d: '描述习惯、事实和长期状态；主语是第三人称单数时动词加 -s/-es。She works from home.' },
      { t: '一般过去时', d: '描述过去某个时间发生的事，动词用过去式。规则动词加 -ed，不规则动词需要逐个记。We left at seven.' },
      { t: '一般将来时', d: 'will 表示临时决定或预测；be going to 更强调已经计划好或有征兆。It is going to rain.' },
    ],
    examples: [
      { en: 'I walk to work every day.', zh: '我每天走路去上班。' },
      { en: 'The rain stopped at midnight.', zh: '雨在午夜停了。' },
      { en: 'We are going to move next month.', zh: '我们下个月打算搬家。' },
    ],
    trap: '在 when、if、unless 引导的时间或条件状语从句里，要用一般现在时代替将来：If it rains, we will stay home. 不要说 If it will rain。',
    quiz: [
      { q: 'If it ______ tomorrow, the match will be cancelled.', options: ['will rain', 'rains', 'rained', 'is going to rain'], a: 1, why: 'if 条件状语从句中“主将从现”，用一般现在时 rains。' },
      { q: 'She ______ to the gym three times a week.', options: ['go', 'goes', 'going', 'gone'], a: 1, why: '主语 She 是第三人称单数，一般现在时动词加 -es。' },
      { q: 'Look at those dark clouds. It ______ rain.', options: ['is going to', 'was', 'did', 'would to'], a: 0, why: '有眼前迹象时用 be going to 表预测。' },
    ],
  },
  {
    id: 'continuous', stage: '时态', title: '进行时与完成时', en: 'Continuous & Perfect Aspects', minutes: 8,
    desc: '正在做、已经做完、还要继续：把动作放到时间里。',
    intro: '时态不只是“什么时候”，还包括“动作处于什么状态”。进行时看“正在”，完成时看“和现在的联系”。',
    formula: 'be doing　|　have/has done　|　have/has been doing　|　had done',
    points: [
      { t: '进行时 be doing', d: '现在进行时表示此刻或现阶段正在进行；过去进行时表示过去某一时刻正在发生。I was reading at nine.' },
      { t: '完成时 have done', d: '现在完成时把过去的动作和现在联系起来：已经完成、经历或持续。常与 already、yet、ever、never、for、since 连用。' },
      { t: '完成进行 & 过去完成', d: 'have been doing 强调持续不断；had done 表示“过去的过去”。She has been waiting for an hour. / By the time we arrived, the film had started.' },
    ],
    examples: [
      { en: 'She has lived here for five years.', zh: '她在这里住了五年了。' },
      { en: 'I have been waiting for an hour.', zh: '我已经等了一个小时了。' },
      { en: 'By the time we arrived, the film had started.', zh: '我们到的时候，电影已经开始了。' },
    ],
    trap: 'buy、die、join、begin 等非延续性动词不能直接与 for + 一段时间连用：不能说 He has bought the car for two years. 要说 He has had the car for two years.',
    quiz: [
      { q: 'I ______ this film three times.', options: ['have seen', 'saw', 'see', 'was seeing'], a: 0, why: '现在完成时表示截至目前的经历，常与次数连用。' },
      { q: 'She ______ in the rain for two hours before the bus came.', options: ['waited', 'has waited', 'had waited', 'was waiting'], a: 2, why: '“等车”发生在 came 之前，是过去的过去，用过去完成时。' },
      { q: 'Which sentence is correct?', options: ['He has joined the club for two years.', 'He has been in the club for two years.', 'He joined the club since two years.', 'He has joined the club since two years.'], a: 1, why: 'join 是短暂动作；表示持续两年的状态要用 be in the club。' },
    ],
  },
  {
    id: 'modals', stage: '基础', title: '情态动词', en: 'Modal Verbs', minutes: 6,
    desc: '能、必须、应该、可能：一句话里的态度。',
    intro: '情态动词表达说话人的态度和判断。它们后面永远接动词原形，没有人称变化。',
    formula: 'can / could / may / might / must / should / would + 动词原形',
    points: [
      { t: '能力与许可', d: 'can 表示能力或随意请求；could、may 更委婉；must 表示必须，mustn’t 表示禁止；don’t have to 表示不必。' },
      { t: '应该与建议', d: 'should / ought to 表示建议或义务；should have done 表示“本应该做却没做”。You should have called me.' },
      { t: '推测', d: 'must 表示肯定推测“一定是”；can’t 表示否定推测“不可能是”；may / might 表示“可能”；might have done 表示对过去的推测。' },
    ],
    examples: [
      { en: 'You must finish it today.', zh: '你今天必须完成它。' },
      { en: 'She might have missed the bus.', zh: '她可能错过了公交车。' },
      { en: 'You should have called me.', zh: '你本应该给我打电话的。' },
    ],
    trap: 'must 的否定推测不是 mustn’t，而是 can’t：He can’t be at home.（他不可能在家。）mustn’t 的意思是“禁止”。',
    quiz: [
      { q: 'You ______ talk loudly in the library.', options: ['mustn’t', 'don’t have to', 'needn’t', 'may'], a: 0, why: '表示“禁止”用 mustn’t。' },
      { q: 'The light is on. He ______ be at home.', options: ['can’t', 'must', 'need', 'would'], a: 1, why: '有灯亮着的肯定证据，用 must 表肯定推测。' },
      { q: 'I missed the train. I ______ earlier.', options: ['should leave', 'should have left', 'must leaving', 'may leave'], a: 1, why: 'should have done 表示“本应该做而没做”。' },
    ],
  },
  {
    id: 'passive', stage: '进阶', title: '被动语态', en: 'The Passive Voice', minutes: 6,
    desc: '不知道谁做的、或受事者更重要时，用 be + done。',
    intro: '当我们更关心“谁被怎么了”，或不知道动作是谁做的，就用被动语态。',
    formula: 'be + 过去分词 (+ by ...)　|　is done / was done / will be done / has been done',
    points: [
      { t: '各时态的被动', d: '把 be 变成对应时态，后面永远跟过去分词：is done、was done、will be done、has been done、is being done。' },
      { t: '只有及物动词有被动', d: 'happen、take place、appear 等不及物动词没有被动语态；look、sound、taste 等系动词也不用被动。' },
      { t: '双宾语与短语动词', d: 'give sb sth 可变为 sb be given sth 或 sth be given to sb；短语动词变被动时介词不能丢：The child is taken care of.' },
    ],
    examples: [
      { en: 'The door was locked from inside.', zh: '门是从里面锁上的。' },
      { en: 'The plan has been approved.', zh: '计划已经获批。' },
      { en: 'He is said to be a genius.', zh: '据说他是个天才。' },
    ],
    trap: 'The accident was happened last night. 是错的：happen 不及物，没有被动语态，应说 The accident happened last night.',
    quiz: [
      { q: 'The bridge ______ next year.', options: ['will build', 'will be built', 'is building', 'builds'], a: 1, why: '桥是被建造的，将来时被动为 will be built。' },
      { q: 'Which sentence is correct?', options: ['The accident was happened yesterday.', 'The accident happened yesterday.', 'The accident is happened yesterday.', 'The accident was happened by yesterday.'], a: 1, why: 'happen 没有被动语态，直接用一般过去时。' },
      { q: 'The room ______ at the moment. Please wait outside.', options: ['is cleaning', 'is being cleaned', 'cleans', 'has cleaned'], a: 1, why: '此刻正在被打扫，用现在进行时被动 is being cleaned。' },
    ],
  },
  {
    id: 'nonfinite', stage: '进阶', title: '非谓语动词', en: 'to do / doing / done', minutes: 8,
    desc: '一个句子只能有一个谓语，其余动词要变形。',
    intro: '英语里一个句子只能有一个谓语动词。第二个、第三个动词要变成不定式、动名词或分词，这就是非谓语动词。',
    formula: 'to do（目的/将来）　|　doing（主动/进行）　|　done（被动/完成）',
    points: [
      { t: '不定式 to do', d: '表示目的、将来或尚未发生的动作；常用在 want、decide、expect 等动词后作宾语，也可作主语和状语。' },
      { t: '现在分词 / 动名词 doing', d: '动名词作主语或宾语（Swimming is fun.）；现在分词作状语时，主语和它是主动关系（Hearing the news, she smiled.）。' },
      { t: '过去分词 done', d: '表示被动或完成，作状语时主语是动作的承受者（Seen from the hill, the city looks small.）；也可作定语和宾语补足语。' },
    ],
    examples: [
      { en: 'I have a lot of work to do.', zh: '我有很多工作要做。' },
      { en: 'Hearing the news, she smiled.', zh: '听到这个消息，她笑了。' },
      { en: 'Seen from the hill, the city looks small.', zh: '从山上看，这座城市显得很小。' },
    ],
    trap: '逻辑主语要一致：Looking out of the window, the bus came. 是错的，因为窗外的看的人是“我”，不是 bus；应改为 Looking out of the window, I saw the bus.',
    quiz: [
      { q: 'I’m looking forward to ______ from you.', options: ['hear', 'hearing', 'heard', 'be heard'], a: 1, why: 'look forward to 中的 to 是介词，后面接动名词 -ing。' },
      { q: '______ the news, he jumped with joy.', options: ['Heard', 'Hearing', 'To hear', 'Hear'], a: 1, why: 'he 是主动听到消息，用现在分词作状语。' },
      { q: 'The problem is not easy ______.', options: ['solve', 'to solve', 'solving', 'solved'], a: 1, why: '形容词后的不定式，不定式主动表被动：not easy to solve。' },
    ],
  },
  {
    id: 'comparison', stage: '基础', title: '比较级与最高级', en: 'Comparatives & Superlatives', minutes: 5,
    desc: '比一比、评一评，还要注意是不是拿同类的东西比。',
    intro: '比较级和最高级是写作里的高频加分点，也是易错点。变化规则之外，更要注意比较对象是否一致。',
    formula: 'as + adj./adv. + as　|　比较级 + than　|　the + 最高级 + in / of　|　倍数 + as...as',
    points: [
      { t: '变化规则', d: '短词加 -er / -est；长词用 more / most；good/well → better → best，bad → worse → worst，many/much → more → most。' },
      { t: '比较级与修饰语', d: '比较级前可用 much、far、even、a lot、a little；不能用 very。表示“越来越……”用比较级 + and + 比较级。' },
      { t: '最高级与倍数', d: '最高级前通常加 the，后接 in + 范围或 of + 同类；倍数表达：This room is three times as large as that one.' },
    ],
    examples: [
      { en: 'The weather today is even worse than yesterday.', zh: '今天的天气比昨天还糟。' },
      { en: 'He runs as fast as his brother.', zh: '他跑得和他兄弟一样快。' },
      { en: 'This room is three times as large as that one.', zh: '这个房间是那个房间的三倍大。' },
    ],
    trap: '比较对象要一致：The weather in Beijing is colder than Guangzhou. 是错的，因为拿北京的 weather 和 Guangzhou 比；应说 than that in Guangzhou。',
    quiz: [
      { q: 'This river is ______ than that one.', options: ['more wide', 'wider', 'widest', 'most wide'], a: 1, why: 'wide 是单音节词，比较级用 wider。' },
      { q: 'It’s getting ______ every day.', options: ['warm and warm', 'warmer and warmer', 'more warm', 'warmest'], a: 1, why: '“越来越……”用比较级 + and + 比较级。' },
      { q: 'He is ______ than his brother.', options: ['very taller', 'much taller', 'more tall', 'the tallest'], a: 1, why: '比较级前用 much 等修饰，不能用 very。' },
    ],
  },
  {
    id: 'relative', stage: '进阶', title: '定语从句', en: 'Relative Clauses', minutes: 7,
    desc: '给一个名词加上一条描述它的尾巴。',
    intro: '定语从句就是放在名词（先行词）后面，用来说明它的句子。关系词既连接两句，又在从句里充当成分。',
    formula: '先行词 + who / whom / whose / that / which / when / where / why + 从句',
    points: [
      { t: '关系代词', d: 'who 指人作主语；whom 指人作宾语；whose 表所属；which 指物；that 既可指人也可指物，不能用在介词后或非限制性从句中。' },
      { t: '关系副词', d: 'when 表时间，where 表地点，why 表原因，它们在从句中作状语；先行词是 way 时可用 in which / that 或省略。' },
      { t: '限制性与非限制性', d: '非限制性定语从句用逗号隔开，补充信息，不能用 that；指整个主句内容时用 which。' },
    ],
    examples: [
      { en: 'The book that you lent me is great.', zh: '你借给我的那本书很棒。' },
      { en: 'She lives in a town where everybody knows each other.', zh: '她住在一个大家都认识彼此的小镇。' },
      { en: 'My father, who is a doctor, works very hard.', zh: '我父亲是医生，工作很努力。' },
    ],
    trap: '非限制性定语从句不能用 that；先行词被 all、the only 等修饰时常用 that；关系代词作宾语时可以省略。',
    quiz: [
      { q: 'This is the house ______ I grew up.', options: ['which', 'that', 'where', 'who'], a: 2, why: '先行词 house 是地点，从句中缺地点状语，用 where。' },
      { q: 'The man ______ car was stolen called the police.', options: ['who', 'whose', 'which', 'that'], a: 1, why: '表示“他的车”，所属关系用 whose。' },
      { q: 'He won the game, ______ excited everyone.', options: ['that', 'which', 'what', 'it'], a: 1, why: '非限制性定语从句指代整个主句内容，用 which。' },
    ],
  },
  {
    id: 'nounclauses', stage: '进阶', title: '名词性从句', en: 'Noun Clauses', minutes: 7,
    desc: '把一个完整句子当成一个名词来用。',
    intro: '名词性从句就是在句子里充当主语、宾语、表语或同位语的从句。选对连接词、用对陈述语序，是关键。',
    formula: 'that / whether (if) / what / who / when / where / why / how + 陈述语序',
    points: [
      { t: '四种位置', d: 'That he lied surprised us.（主语从句）/ I know that he lied.（宾语从句）/ The truth is that he lied.（表语从句）/ The news that he lied is true.（同位语从句）' },
      { t: '连接词的选择', d: 'that 不作成分、无意义；whether / if 表“是否”；what 表“……的东西/事情”并在从句中作成分；wh- 词保留自己的疑问含义。' },
      { t: '陈述语序', d: '所有名词性从句都必须用“主语 + 谓语”的陈述语序，不能用疑问句的倒装：I wonder where he lives. 不说 where does he live。' },
    ],
    examples: [
      { en: 'That he passed the exam surprised everyone.', zh: '他通过了考试，这让所有人都很惊讶。' },
      { en: 'I wonder whether she will come.', zh: '我想知道她是否会来。' },
      { en: 'The truth is that we were wrong.', zh: '事实是我们错了。' },
    ],
    trap: 'whether 可以引导主语从句和介词后宾语从句；if 不能。主语从句中的 that 不能省略：That he came late is true.',
    quiz: [
      { q: '______ he will come is still unknown.', options: ['That', 'Whether', 'If', 'What'], a: 1, why: '表达“是否”的主语从句用 Whether，不用 If。' },
      { q: 'Could you tell me ______?', options: ['where is the station', 'where the station is', 'where does the station lie', 'the station where is'], a: 1, why: '宾语从句要用陈述语序。' },
      { q: '______ surprised me most was his calm voice.', options: ['That', 'What', 'Which', 'Whether'], a: 1, why: 'What 引导主语从句并在从句中作主语。' },
    ],
  },
  {
    id: 'adverbial', stage: '进阶', title: '状语从句与倒装', en: 'Adverbial Clauses & Inversion', minutes: 7,
    desc: '时间、原因、让步、条件——让句子有层次；倒装让强调更有力量。',
    intro: '状语从句说明动作发生的时间、原因、让步、条件或结果。倒装则把谓语或助动词提到主语前，用来强调或保持平衡。',
    formula: 'when / because / although / if / so...that　|　否定词或 only + 助动词 + 主语 + 动词',
    points: [
      { t: '常见状语从句', d: '时间 when、while、before、after；原因 because、since；让步 although、though、even if；条件 if、unless；结果 so...that、such...that。' },
      { t: '主将从现', d: '时间、条件状语从句用一般现在时表将来：When he comes, I will tell him. 让步从句也不能和 but 连用。' },
      { t: '倒装', d: '否定词（never、seldom、hardly、not only 等）及 only + 状语位于句首时，主句用部分倒装：Never have I seen such a storm. / Only then did I understand.' },
    ],
    examples: [
      { en: 'Although it was late, we kept walking.', zh: '虽然很晚了，我们还是继续走。' },
      { en: 'Never have I seen such a storm.', zh: '我从没见过这样的暴风雨。' },
      { en: 'So tired was he that he fell asleep at once.', zh: '他太累了，立刻就睡着了。' },
    ],
    trap: 'although / though 不与 but 连用，because 不与 so 连用；hardly...when... 结构中主句常用过去完成时：Hardly had he sat down when the phone rang.',
    quiz: [
      { q: '______ it was raining heavily, they went out.', options: ['Because', 'Although', 'So', 'But'], a: 1, why: '前后是让步关系，用 Although；后面不能再加 but。' },
      { q: 'Only when he left ______ how much he loved her.', options: ['he realized', 'did he realize', 'he did realize', 'realized he'], a: 1, why: 'Only + 状语从句位于句首，主句用部分倒装 did he realize。' },
      { q: 'I will call you as soon as I ______ there.', options: ['will get', 'get', 'got', 'am getting'], a: 1, why: 'as soon as 引导时间状语从句，用一般现在时表将来。' },
    ],
  },
  {
    id: 'subjunctive', stage: '进阶', title: '虚拟语气', en: 'The Subjunctive Mood', minutes: 7,
    desc: '明明没发生，却要这样说：假设、愿望与建议。',
    intro: '虚拟语气用来表达与事实相反的假设、愿望、建议或命令。时间向前退一步，是它的核心。',
    formula: 'If + were/did, would/could + do　|　If + had done, would have done　|　suggest/insist/demand + (should) do',
    points: [
      { t: '与现在相反', d: 'if 从句用一般过去时（be 动词一律用 were），主句用 would / could + 动词原形：If I were you, I would take the offer.' },
      { t: '与过去相反', d: 'if 从句用过去完成时，主句用 would / could have done：If we had left earlier, we would not have missed the train.' },
      { t: '愿望与建议', d: 'wish / if only 后用虚拟语气；suggest、insist、demand、order、recommend 后应用 (should) + 动词原形：The doctor insisted that he stay in bed.' },
    ],
    examples: [
      { en: 'If I were you, I would take the offer.', zh: '如果我是你，我会接受这份提议。' },
      { en: 'If we had left earlier, we would not have missed the train.', zh: '要是我们早点出发，就不会错过火车了。' },
      { en: 'I wish I had more time.', zh: '我希望我有更多时间。' },
    ],
    trap: '省略 if 时要把 were / had / should 提前：Were I you... / Had we left earlier...；suggest 表“暗示”时不用虚拟语气。',
    quiz: [
      { q: 'If I ______ you, I would accept the job.', options: ['am', 'was', 'were', 'have been'], a: 2, why: '与现在事实相反，be 动词一律用 were。' },
      { q: 'If she had studied harder, she ______ the exam.', options: ['would pass', 'would have passed', 'passed', 'will pass'], a: 1, why: '与过去事实相反，主句用 would have done。' },
      { q: 'The doctor suggested that he ______ in bed for a week.', options: ['stays', 'stayed', 'stay', 'staying'], a: 2, why: 'suggest 表“建议”，从句用 (should) + 动词原形，should 常省略，故用 stay。' },
    ],
  },
];

export const GRAMMAR_STAGES = ['基础', '时态', '进阶'];
