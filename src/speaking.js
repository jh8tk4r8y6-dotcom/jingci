// 鲸词 · 48 句高频口语，按真实场景分组
export const SPEAKING_PACKS = [
  {
    id: 'meet', title: '初次见面', en: 'First Meetings', level: '入门', voice: 'Ava', voiceId: 'en-US-AvaMultilingualNeural',
    desc: '认识新朋友、交换联系方式', tip: '重音放在关键词上，句尾用升调会更友好。',
    sentences: [
      { en: "Hi, I'm Lin. Nice to meet you.", zh: '嗨，我是林。很高兴认识你。' },
      { en: "How's it going? Long time no see.", zh: '最近怎么样？好久不见。' },
      { en: "I've heard a lot about you.", zh: '久仰大名。' },
      { en: "Sorry, I didn't catch your name.", zh: '抱歉，我没听清你的名字。' },
      { en: 'What do you do for a living?', zh: '你是做什么工作的？' },
      { en: "I'd love to stay in touch.", zh: '我很想保持联系。' },
    ],
  },
  {
    id: 'cafe', title: '咖啡店与餐厅', en: 'Café & Restaurant', level: '入门', voice: 'Andrew', voiceId: 'en-US-AndrewMultilingualNeural',
    desc: '点单、提要求、结账', tip: '用 Could I... / I’d like... 比 I want... 更礼貌。',
    sentences: [
      { en: 'Could I get a large latte, please?', zh: '请给我一杯大杯拿铁。' },
      { en: 'For here or to go?', zh: '在这里吃还是带走？' },
      { en: "I'll have the same, please.", zh: '我也要一样的，谢谢。' },
      { en: 'Could we have the menu, please?', zh: '可以给我们菜单吗？' },
      { en: "I'm allergic to peanuts.", zh: '我对花生过敏。' },
      { en: 'Could I get the check, please?', zh: '请问可以结账吗？' },
    ],
  },
  {
    id: 'travel', title: '机场与旅行', en: 'Airport & Travel', level: '入门', voice: 'Emma', voiceId: 'en-US-EmmaMultilingualNeural',
    desc: '值机、行李、转机', tip: 'Could you... 句型开头，礼貌询问不尴尬。',
    sentences: [
      { en: 'Where is the check-in counter?', zh: '值机柜台在哪里？' },
      { en: "I'd like a window seat, please.", zh: '我想要靠窗的座位。' },
      { en: 'How long is the layover?', zh: '转机要等多久？' },
      { en: "My luggage hasn't arrived yet.", zh: '我的行李还没到。' },
      { en: 'Could you show me on the map?', zh: '可以在地图上指给我看吗？' },
      { en: 'What time do we start boarding?', zh: '我们几点开始登机？' },
    ],
  },
  {
    id: 'city', title: '问路与出行', en: 'Getting Around', level: '入门', voice: 'Brian', voiceId: 'en-US-BrianMultilingualNeural',
    desc: '迷路了？这样问就对了', tip: '先礼貌开口 Excuse me，再问问题。',
    sentences: [
      { en: 'Excuse me, how do I get to the station?', zh: '打扰一下，去车站怎么走？' },
      { en: 'Is it within walking distance?', zh: '走路能到吗？' },
      { en: 'Go straight and turn left at the lights.', zh: '直走，在红绿灯处左转。' },
      { en: 'Does this bus go downtown?', zh: '这辆公交车去市中心吗？' },
      { en: 'Could you call a taxi for me?', zh: '可以帮我叫辆出租车吗？' },
      { en: 'How long does it take to get there?', zh: '去那里要多久？' },
    ],
  },
  {
    id: 'work', title: '工作与面试', en: 'Work & Interviews', level: '进阶', voice: 'Hollie', voiceId: 'en-GB-HollieNeural',
    desc: '自我介绍、谈优势、跟进进度', tip: '说优势时加一个具体例子，会更有说服力。',
    sentences: [
      { en: 'Tell me a little about yourself.', zh: '请简单介绍一下你自己。' },
      { en: "I'm good at solving problems under pressure.", zh: '我擅长在压力下解决问题。' },
      { en: 'Why do you want to work here?', zh: '你为什么想在这里工作？' },
      { en: 'Could you walk me through your idea?', zh: '能把你的想法详细讲一遍吗？' },
      { en: "I'd like to follow up on my application.", zh: '我想跟进一下我的申请。' },
      { en: 'Can we schedule a quick call?', zh: '我们可以约个简短的电话吗？' },
    ],
  },
  {
    id: 'opinion', title: '表达观点', en: 'Giving Opinions', level: '进阶', voice: 'Oliver', voiceId: 'en-GB-OliverNeural',
    desc: '同意、反对、换个说法', tip: '先肯定再转折：I see your point, but... 更得体。',
    sentences: [
      { en: 'In my opinion, the plan needs more time.', zh: '在我看来，这个计划还需要更多时间。' },
      { en: 'I see your point, but I disagree.', zh: '我明白你的意思，但我不同意。' },
      { en: "On the one hand, it's cheaper. On the other, it's slower.", zh: '一方面它更便宜，另一方面它更慢。' },
      { en: 'What makes you say that?', zh: '你为什么这么说？' },
      { en: 'Let me put it another way.', zh: '让我换一种说法。' },
      { en: "That's exactly how I feel.", zh: '这正是我的感受。' },
    ],
  },
  {
    id: 'social', title: '情绪与社交', en: 'Feelings & Socializing', level: '入门', voice: 'Emma', voiceId: 'en-US-EmmaMultilingualNeural',
    desc: '感谢、道歉、安慰、约见面', tip: '语气词和停顿也是口语的一部分，别急着背快。',
    sentences: [
      { en: 'I really appreciate your help.', zh: '非常感谢你的帮助。' },
      { en: "I'm sorry to hear that.", zh: '听到这个我很难过。' },
      { en: 'No worries. It happens.', zh: '没事，这种事难免。' },
      { en: 'Do you mind if I join you?', zh: '介意我加入吗？' },
      { en: "I didn't mean it that way.", zh: '我不是那个意思。' },
      { en: "Let's grab a coffee sometime.", zh: '改天一起喝杯咖啡吧。' },
    ],
  },
  {
    id: 'help', title: '紧急求助', en: 'Emergencies', level: '入门', voice: 'Brian', voiceId: 'en-US-BrianMultilingualNeural',
    desc: '身体不适、丢东西、听不懂', tip: '紧急时先说关键词：Help! Doctor! Police! 再补完整句。',
    sentences: [
      { en: 'Help! I need a doctor.', zh: '帮帮忙！我需要医生。' },
      { en: 'Call the police, please.', zh: '请报警。' },
      { en: 'I lost my passport.', zh: '我的护照丢了。' },
      { en: 'Is there a pharmacy nearby?', zh: '附近有药店吗？' },
      { en: 'Could you speak more slowly?', zh: '可以说慢一点吗？' },
      { en: "Please don't move. I'll call for help.", zh: '请别动，我去叫人帮忙。' },
    ],
  },
];

export const SPEAKING_TIPS = [
  { title: '听三遍，再开口', text: '先完整听两遍把握节奏，第三遍小声跟读。不要急着大声读错。' },
  { title: '抓重音，不抓每个音', text: '句子里的名词、动词、形容词要重读；冠词、介词读轻。模仿起伏比逐字清楚更重要。' },
  { title: '录下来，自己当考官', text: '回放录音，和示范对比三件事：重音在哪、哪里连读、句尾语调。' },
];
