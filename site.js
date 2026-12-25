const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const header = $('.header');
const hero = $('.hero');
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const short = matchMedia('(max-width:920px)');
const playback = $('.playback');
const mouse = matchMedia('(hover: hover) and (pointer: fine)');
let lenis;
function setupScroll() {
  lenis?.destroy();
  lenis = !reduce.matches && mouse.matches && window.Lenis ? new Lenis({
    lerp:.16, smoothWheel:true, syncTouch:false, autoRaf:true,
    prevent: element => element.closest?.('[data-lenis-prevent]')
  }) : null;
}
setupScroll();
reduce.addEventListener('change', setupScroll);
mouse.addEventListener('change', setupScroll);
function lock() {
  if (header.classList.contains('expanded') || $('dialog[open]')) lenis?.stop();
  else lenis?.start();
}
const burger = $('.menu');
function menu(open) {
  header.classList.toggle('expanded', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  lock();
  if (open) $('#nav a').focus({preventScroll:true});
}
burger.onclick = () => menu(!header.classList.contains('expanded'));
document.addEventListener('click', e => {
  if (e.target.closest('.menu')) return;
  if (header.classList.contains('expanded')) menu(false);
});
document.addEventListener('focusin', e => {
  if (!header.contains(e.target) && header.classList.contains('expanded')) menu(false);
});
short.addEventListener('change', () => menu(false));
document.addEventListener('keydown', e => {
  if (header.classList.contains('expanded') && e.key === 'Escape') { menu(false); burger.focus(); }
});
all('a[href^="#"]:not([data-book])').forEach(link => link.addEventListener('click',e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !link.hash) return;
  const target = $(link.hash);
  if (!target) return;
  e.preventDefault();
  menu(false);
  if (target.hasAttribute('data-master')) selectMaster(Number(target.dataset.master),true);
  if (location.hash !== link.hash) history.pushState(null,'',link.hash);
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(target,{duration:1.03,easing:t=>1-Math.pow(1-t,4)});
  } else target.scrollIntoView({behavior:reduce.matches?'instant':'smooth'});
}));
// Mouse previews last until exit. A tap or keyboard press toggles the same text.
let activeWay = null;
function showWay(active) {
  if (activeWay === active) return;
  activeWay?.setAttribute('aria-expanded','false');
  activeWay = active;
  activeWay?.setAttribute('aria-expanded','true');
}
for (const way of all('.way')) {
  let pointerType;
  way.addEventListener('pointerdown', e => { pointerType = e.pointerType; });
  way.addEventListener('pointerenter', e => {
    if (mouse.matches && e.pointerType === 'mouse') showWay(way);
  });
  way.addEventListener('pointerleave', e => {
    if (mouse.matches && e.pointerType === 'mouse' && way === activeWay) showWay(null);
  });
  way.addEventListener('click', e => {
    // WebKit can label the click following a touch as a mouse event.
    if (mouse.matches && e.detail && pointerType === 'mouse') showWay(way);
    else showWay(way === activeWay ? null : way);
  });
}
document.addEventListener('click', e => {
  if (!e.target.closest('.way')) showWay(null);
});
document.addEventListener('focusin', e => {
  if (activeWay && !activeWay.contains(e.target) && e.target.matches(':focus-visible')) showWay(null);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') showWay(null);
});

const booking = $('#booking');
function show(dialog) {
  menu(false);
  if (!dialog.open) dialog.showModal();
  lock();
  dialog.scrollTop = 0;
}
function hide(dialog) {
  if (dialog.classList.contains('leaving')) return;
  function finish() { dialog.close(); lock(); dialog.classList.remove('leaving'); }
  if (reduce.matches) return finish();
  dialog.classList.add('leaving');
  setTimeout(finish, 200);
}
all('dialog').forEach(dialog => {
  dialog.querySelector('.dismiss').onclick = () => hide(dialog);
  dialog.addEventListener('cancel', e => { e.preventDefault(); hide(dialog); });
  dialog.addEventListener('click', e => { if (e.target === dialog) hide(dialog); });
});
booking.addEventListener('keydown', () => booking.classList.remove('via-pointer'));
all('[data-book]').forEach(link => link.onclick = e => {
  e.preventDefault();
  booking.classList.toggle('via-pointer', e.detail > 0);
  show(booking);
});
let reset;
booking.querySelector('.copy-number').onclick = async function () {
  const number = $('.phone').getAttribute('href').slice(4);
  const label = this.querySelector('span');
  let copied = false;
  try {
    await navigator.clipboard.writeText(number);
    copied = true;
  } catch {
    const field = document.createElement('textarea');
    field.value = number;
    field.style.cssText = 'position:fixed;opacity:0;left:0;top:0';
    booking.append(field);
    field.select();
    try { copied = document.execCommand('copy'); } catch {}
    field.remove();
    this.focus();
  }
  label.textContent = copied ? 'Номер скопирован' : number;
  clearTimeout(reset);
  reset = setTimeout(() => label.textContent = 'Скопировать номер', 3200);
};

all('dialog').forEach(d => d.addEventListener('close',lock));

// Published names are kept offline so the directory also works in the HTML export.
const students = [[["Яо Цзунсюнь","姚宗勋"],["Чжао Даосинь (Чжао Эньцин)","赵道新"],["Бу Эньфу","卜恩富"],["Хань Синцяо","韩星樵"],["Чжан Эньтун","张恩桐"],["Чжао Фэнъяо","赵逢尧"],["Ван Даочжуан","王道庄"],["Ван Даонань","王道南"],["Ван Юйфан","王玉芳"],["Ван Юйбай","王玉白"],["Ци Чжиду","齐执度"],["Чжоу Цзыянь","周子炎"],["Чжан Дяньцин","章殿卿"],["Гао Чжэньдун","高振东"],["Цю Чжихэ","裘稚和"],["Гу Сяочи","顾小痴"],["Ма Цичан","马骐昌"],["Чжэн Чжисун","郑志崧"],["Мяо Чуньюй","苗春畬"],["Чжан Цзунхуэй","张宗慧"],["Чжао Цзояо","赵佐尧"],["Лю Хуэйчэнь","刘汇臣"],["Ю Пэнси","尤澎熙"],["Чжан Чанъи","张长义"],["Чжан Чансинь","张长信"],["Хань Синъюань","韩星垣"],["Ван Шухэ","王叔和"],["Ма Цзяньчао","马建超"],["Нин Дачунь","宁大椿"],["Хуан Шоутин","黄寿亭"],["Ян Дэмао","杨德茂"],["Ли Юнцзун","李永宗"],["Ао Шопэн","敖硕鹏"],["Чжан Чжун","张中"],["Чжан Фу","张孚"],["Доу Шимин","窦世明"],["Ван Юйсян","王玉祥"],["Ван Бинькуй","王斌魁"],["Ян Шаогэн","杨绍庚"],["Ван Шичуань","王十川"],["Кун Цинхай","孔庆海"],["Доу Босян","窦伯祥"],["Доу Илуань","窦以銮"],["Тан Жукунь","汤汝琨"],["Ма Цзилян","马骥良"],["Ли Вэньтао","李文涛"],["Ли Цзяньюй","李见宇"],["Ли Чжилян (Ли Юнлян)","李志良"],["Чжао Хуафан","赵华舫"],["Яо Хайчуань","姚海川"],["Лян И","梁揖"],["Лэй Тяньи","雷天一"],["Ло Шаофэн","罗少峰"],["Ма Юйцин","马玉青"],["Чжао Чжунъюань","赵中原"],["Ли Ли","礼立"],["Чжу Яотин","朱垚葶"],["Чэн Чжихао","程志灏"],["Чжэн Чаосян","郑朝向"],["Ван Тяньшо","王天铄"],["Доу Шичэн","窦世成"],["Ао Шохун","敖硕鸿"],["Ао Шолян","敖硕良"],["Тун Гоцзао","佟国藻"],["Цзяо Цзиньган","焦金刚"],["Чжан Кэ","张克"],["Кэнъити Саваи","泽井健一"],["Сунь Вэньцин","孙闻青"],["Цинь Чунсань","秦重三"],["Ху Яочжэнь","胡耀贞"],["Чэнь Хайтин","陈海亭"],["Юй Юннянь","于永年"],["Бу Юйкунь","步毓昆"],["Ван Шаолань","王少兰"],["Го Ляньинь","郭连荫"],["Юань Цзинцюань","袁敬泉"],["Ли Син","李兴"],["Хань Сыхуан","韩嗣煌"],["Би Цзинкэ","秘静克"],["Лю Цзепин","刘阶平"],["Пан Гуйлинь","庞桂林"],["Хэ Цзинъюй","何镜宇"],["Хэ Цзинпин","何镜平"],["Чжоу Бинцянь","周秉谦"],["Ань Яосянь","安耀先"],["Сунь Коцюань","孙阔泉"],["Гуань Сяовэнь","管筱文"],["Ван Цзэминь","王泽民"],["Лу Чжэнвэнь","卢正文"],["Чэнь Би","陈璧"],["Чжэн Вэнь","郑文"],["У Чжэньфа","吴振法"],["Чжао Яньшэн","赵宴升"],["Хун Ляньшунь","洪连顺"]],[["Сюй Жухай","许汝海"],["Ван Сюаньцзе","王选杰"],["Бай Цзиньцзя","白金甲"],["Чжао Сюйцюань","赵绪泉"],["Ван Течэн","王铁成"],["Оуян Чэн","欧阳诚"],["Чжан Хунчэн","张鸿诚"],["Бо Цзяцун","薄家聪"],["Ван Цзиньмин","王金铭"],["Яо Чэнгуан","姚承光"],["Яо Чэнжун","姚承荣"],["Лю Пулэй","刘普雷"],["Цзян Шанхун","江上虹"],["Чжоу Бэйцзинь","周北进"],["Оуян Мин","欧阳明"],["Ван Шувэнь","王书文"],["Чжоу Чжэньмин","周振明"],["Ши Ин","施英"],["Дин И","丁一"],["Ли Линь","李林"],["Ли Чанцин","李长庆"],["Ли Линь","李麟"],["Го Гуйчжи","郭贵志"],["Ли Шите","李世铁"],["Ли Шиган","李世钢"],["Ли Пушэн","李朴生"],["Сюй Яохуань","徐耀寰"],["Ню Баогуй","牛宝贵"],["Ван Юнхай","王永海"],["Сёстры Цяо","乔氏姐妹"],["Хо Чжэньхуань","霍震寰"],["Цуй Жуйбинь","崔瑞彬"],["У Сесюй","吴燮煦"],["Чжан Сянхэн","张湘衡"],["Ли Хунцы","李鸿慈"],["Сюй Чжицзюнь","徐志军"],["Шан Цзиньтан","尚金堂"],["Линь Чжаолунь","林肇仑"],["Чжэн Хунлян","郑洪亮"],["Чжан Цзэнжуй","张增瑞"],["Чжан Гокуй","张国奎"],["Чжан Тянькуань","张天宽"],["Бао Юнган","鲍永刚"],["Вэй Юйчжу","魏玉柱"],["Хун Цичжун","洪启钟"],["Го Чжаохуэй","郭照辉"],["Мэнь Дяньли","门殿利"],["Лю Баосин","刘宝兴"],["Лю Баоцай","刘宝财"],["Ся Чэнцюнь","夏成群"],["Бай Сюэчжэн","白学政"],["У Сяонань","武小南"],["Ли Хунцзинь","李鸿锦"],["Сунь Чанфу","孙长芙"],["Ван Баоцзюнь","王宝君"],["Ван Кэцзянь","王克俭"],["Чжу Хунъин","朱洪英"],["Ли Вэнькуй","李文魁"],["Хуа Цзайгуй","华再贵"],["Цуй Юйсэнь","崔玉森"],["Цзэн Цзиюань","曾纪元"],["Лю Чэндао","刘承道"],["Тун Хоу","佟厚"],["Чжоу Чэнцзян","周成江"],["Лю Юнь","刘云"],["Лу Сян","卢祥"],["Сюй Хуаньгуан","徐焕光"],["Чжан Вэньсянь","张文献"],["Чжан Кэчжун","张可钟"],["Ма Фуцю","马福秋"],["Цуй Фушань","崔福山"],["Цзя Сяоин","贾小英"],["Цзюй Шиюань","剧世元"],["Люй Сяншуй","吕香水"],["Гао Чанъю","高长友"],["Чжан Чанчжэн","章长征"],["Пэн Чжэньди","彭振镝"],["Ма Чжицзян","马志江"],["Сюэ Сыци","薛嗣奇"],["Янь Кэцян","燕克强"],["Цзян Чуньлун","姜春龙"],["Чжи Хуайчунь","支怀春"],["Хэ Гуанпэй","何光培"],["Го Фулинь","郭福林"],["Сэйдзи Сато","佐藤圣二"],["Чжэн Фуци","郑福歧"],["Сунь Цзяфу","孙家福"],["Чжан Минчжэ","张明哲"],["Цай Вэньюй","蔡文玉"],["Ма Чаодун","马朝东"],["Ма Лунсян","马龙骧"],["Чжан Шуфан","张树芳"],["Чжао Яньфэн","赵岩峰"],["Син Дамин","邢大明"],["Чжоу Фэнмин","周凤鸣"],["Ли Дэлинь","李德林"],["Шэнь Цзилян","沈继良"],["Дан Сюэтянь","党雪田"],["Чжан Цзеши","张结实"],["Хэ Чжунчэнь","贺仲晨"],["Пэн Аньди","彭安弟"]],[["Николай Стёпкин",""],["Андрей Бражников","安德鲁","Андрей (Россия)"],["Лю Дяньчжан","刘殿章"],["Лю Чансо","刘长锁"],["Ди Ляньди","狄连弟"],["Чжао Шукунь","赵树坤"],["Чэнь Гобяо","陈国彪"],["Илия (Франция)","伊利亚"],["Ван Цзиньхай","王金海"],["Гао Сюэ","高雪"],["Дин Гайлу","丁改路"],["Вэнь Жунго","闻荣国"],["Ню Цзин","牛静"],["Чжан Баоцзинь","张宝金"],["Жун Тецян","荣铁强"],["Ли Дань","李丹"],["Ван Хаожань","王浩然"],["Ху Кэсун","胡克松"],["Гуань Сяогэн","管晓耕"],["Сунь Сянъюн","孙向勇"],["Лю Бои","刘伯一"],["Вэнь Гоцин (Великобритания)","温国清"],["Цзэн Инпин (Великобритания)","曾英平"],["Чэнь Лифэй","陈立飞"],["Пин Ань","平安"],["Ло Чжаого","罗兆国"],["Чжоу Вэньлян","周文亮"],["Ван Цзиньси","王金溪"],["Хань Шэнцзюнь","韩胜军"],["Лю Цзюнь","刘军"],["Жао Шаоцян","饶少强"],["Цзинь Чуньши","金淳石"],["Сюй Сянмин","徐向明"],["Цзэн Сяотао (США)","曾小涛"],["Цао Юйху","曹玉虎"],["Ли Дунпин","李东平"],["Юэ Цзянхуа","岳江华"],["Го Цзинжу","郭景如"],["Дун Икан","董毅康"],["Сян Цзяньпин","项剑平"],["У Нэнчжоу","吴能周"],["Ли Цзюнь","李军"],["Гун Дун","龚东"],["Чэнь Миньтянь","陈民田"],["Чэнь Минчжэнь","陈明臻"],["Лю Чанчжэн","刘长征"],["Шан Юфу","尚有福"],["Ма Юйчэн","马玉成"],["Тан Чжии","唐志毅"],["Цзань Цзинъу","昝景武"],["Го Яньхуэй","郭艳辉"],["Ван Хуайгэн","王怀庚"],["Дин И","丁毅"],["Цзянь Дуншэн","简冬生"],["Ван Вэй","王伟"],["Жэнь Синьсюй","任新旭"],["Сюй Хуэйфэн","许辉锋"],["Лу Чжаньлэй","鲁展雷"],["Нин Чжэнь","宁震"],["Ли Ликунь","李立昆"],["Ван Сунхай","王松海"],["Фу Гуанчжи","付广峙"],["Е Минцян (Малайзия)","叶明强"],["Чжоу Цуйфан","周萃芳"],["Чжоу Цуйсю","周萃秀"],["Лю Чжэньи","刘振义"],["Чжан Цзе","张杰"],["Чжан Гэ","张戈"],["Хэ Вэй","何伟"],["Чжан Шуцян","张树强"],["Ли Тецзюнь","李铁君"],["Го Вэй","郭巍"],["Дун Эньтао","董恩涛"],["Миншань (Франция)","明山"],["Ван Чжэнькай","王振凯"],["Ян Цибао","杨其宝"],["Лай Мин","赖明"],["Чжэн Дунхун","郑东红"],["Ю Хайбао","由海豹"],["Цянь И","钱义"],["Цзин Лулу","荆露露"],["Юань Пэнфу","苑鹏夫"],["Линь Гоцин","林国清"],["Мишель (Франция)","米歇尔"],["Хао Хунбяо","郝宏飚"],["Чжоу Чаншуй","周长水"],["Чжэн Хуаньюй","郑环宇"],["Лю Дэцзюнь","刘德军"],["Ювэнь (Франция)","尤文"],["Хуан Цзиньшэн","黄金生"],["Чжоу Фань","周凡"],["Цзинь Жэньлинь","金仁霖"],["Ли Дунбинь","李东斌"],["Чжан Юнлай","张永来"],["Хуан Чжанъян","黄章洋"],["Ацзюнь (Великобритания)","阿俊"],["Юань Инсян","袁英翔"],["Янь Шулян","闫书亮"],["У Дэцзюнь","武德君"],["Чжан Хао","张浩"],["Чэнь Гуанхун","陈光宏"],["Николя (Франция)","尼古拉"],["Мэй Вэйцюнь","梅为群"],["Ван Фувэй","王夫伟"],["Цзань Цзиньпяо","昝金票"],["Чжан Синьинь","张新银"],["У Цзэчэн","吴则呈"],["Хуан Чанвэй","黄长伟"],["Янь Кэцинь","闫克勤"],["Гао Сян","高翔"],["Цзоу Фэн","邹峰"],["Сюй Баоцинь","徐宝琴"],["Лю Найли","刘乃立"],["Ма Цзяньсинь","马建新"],["Ван Фэй","王飞"],["Цуй Цзяньфэй","崔建飞"],["Чжо Гожуй","卓国瑞"],["Мацзи (Франция)","马奇"],["Ван Шаочун","王少冲"],["Фу Хуншэн","付鸿生"],["Ли Юнхун","李永红"],["У Тинчан","吴廷昌"],["Бай Фэнци","白峰岐"],["Чжан Жэньцюн","张仁琼"],["Чжан Цзивэнь","张继文"],["Тянь Лицзюнь","田立军"],["Сунъинь (Израиль)","松隐"],["Чжоу Тун","周统"],["Ван Голян","王国梁"],["Чжан Вэньмин","张文明"],["Чжай Фуцян","翟福强"],["Фэн Чжижэнь","冯志仁"],["Го Цзяньцзюнь","郭建军"],["Яо Вэньмин","姚文明"],["Ху Тин","胡婷"],["Линь Цитай","林启泰"],["Ли Лянь","李莲"],["Линь Фэн","林峰"],["Чжай Фуминь","翟福民"],["Гань Чжаофэнь","甘兆分"],["Пи Хунфэн","皮宏锋"],["Го Хунцзунь","郭泓樽"],["Чжан Шо","张硕"],["Лю Шишэн","刘释声"],["Чэнь Шаофу","陈绍富"],["Чэнь Чжэньян","陈振阳"],["Чэнь Чаоцюнь","陈超群"],["Конрад (Франция)","康拉德"],["Чжай Цзыцин","翟子青"],["Цюй Синцзянь","璩兴建"],["Фу Сяоцинь","付晓琴"],["Ян Тао","杨涛"],["Цзян Сяобинь","姜晓彬"],["Ван Цзюнь","王军"],["Ху Бокан","胡伯康"],["Сюй Гуйлинь","徐贵林"],["Лю Индун","刘英东"],["Гао Гэ","高戈"],["Лян Цзиньфэй","梁今飞"],["Хуан Вэйдун","黄伟东"],["Тянь Юань","田原"],["Чэнь Лисинь","陈立新"],["Лю Шиюн","刘世勇"],["Чжэн Вэй","郑伟"],["Жун Юэлинь","荣跃林"],["Лян Фан","梁放"],["Фань Жань","范然"],["Ли Минжуй","李明睿"],["Ван Ядун","王亚东"],["Гао Юэ","高越"],["Е Дэцзюнь","叶得军"],["Жун Яньцин","戎彦卿"],["Лю Сяньцзюнь","刘宪军"],["Ван Бинлинь","王秉琳"],["Ли Лэй","李雷"],["Ван Юнчао","王用超"],["Гао Фэн","高峰"],["Ван Хайпин","王海平"],["Чжан Ци","张琦"],["Ли Сяомин","李小明"],["Ван Хуа","王华"],["Чжоу Тао","周涛"],["Цзян Хайпэн","姜海鹏"],["Цюань Ю","全友"],["Хань Юнбо","韩咏伯"],["Хао Яньбинь","郝延滨"],["Чжан Юньфэн","张云峰"],["Сюй Шаньлян","徐善良"],["Ян Цзюньфэн","杨俊峰"],["У Лун","吴龙"],["Ян Юньхай","杨云海"],["Цуй Сяомэн","崔晓蒙"],["Фэн Лэй","冯磊"],["Сюй Бинъяо (Малайзия)","徐丙耀"],["Хуан Чжэньнин (Малайзия)","黄振宁"]]];
const people = all('[data-master]');
const toggles = all('[data-directory]');
const directory = $('#directory');
const search = $('#pupil-search');
const perPage=16;
let selected=0, page=0;
const fold = s => s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9一-鿿]/g,'');
function showNames() {
  const keyword=fold(search.value);
  const items=students[selected].filter(row=>fold(row.join(' ')).includes(keyword));
  const pages=Math.max(1,Math.ceil(items.length/perPage));
  page = Math.max(0,Math.min(pages-1,page));
  $('#pupils').replaceChildren(...items.slice(page*perPage,(page+1)*perPage).map(([name,chinese])=>{
    const li=document.createElement('li');
    const han=document.createElement('span');
    han.lang='zh';
    han.textContent=chinese;
    li.append(name,han);
    return li;
  }));
  $('#total').textContent=items.length ? 'Записей в списке — '+items.length : 'Совпадений нет. Попробуйте другую часть имени.';
  $('#page-count').textContent=(page+1)+' / '+pages;
  $('.pages').hidden=pages===1;
  all('[data-pager]').forEach((el,i)=>el.disabled=i===0?page===0:page===pages-1);
  lenis?.resize();
}
function catalogue(open) {
  directory.hidden=!open;
  toggles.forEach((b,i)=>{
    const active=open && i===selected;
    b.setAttribute('aria-expanded',active);
    b.firstChild.textContent=active?'Свернуть список ':'Список учеников ';
    b.lastElementChild.textContent=active?'−':'+';
  });
  if(open){
    search.value='';
    page=0;
    $('#roster-name').textContent=toggles[selected].parentNode.querySelector('h4').textContent;
    showNames();
    search.focus({preventScroll:true});
    if (lenis) lenis.scrollTo(directory,{duration:.7});
    else directory.scrollIntoView();
  }
}
function selectMaster(number,focus=false) {
  catalogue(false);
  selected=number;
  $('.track-line').style.setProperty('--active',number);
  people.forEach((button,i) => {
    const active=number===i;
    button.setAttribute('aria-selected',active);
    button.tabIndex=active?0:-1;
    document.getElementById(button.getAttribute('aria-controls')).hidden=!active;
  });
  if (focus) people[number].focus({preventScroll:true});
  lenis?.resize();
}
function showLinkedMaster() {
  const index = people.findIndex(item => '#' + item.id === location.hash);
  if (index >= 0) selectMaster(index);
}
window.addEventListener('hashchange',showLinkedMaster);
showLinkedMaster();
people.forEach((button,index)=>{
  button.onclick=()=>selectMaster(index);
  button.onkeydown=e=>{
    const dir={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1};
    if (!(e.key in dir) && !['Home','End'].includes(e.key)) return;
    e.preventDefault();
    selectMaster(e.key==='Home'?0:e.key==='End'?people.length-1:(index+dir[e.key]+people.length)%people.length,true);
  };
});
all('[data-master-next]').forEach(b=>b.onclick=()=>{
  selectMaster(Number(b.dataset.masterNext),true);
  const portrait=people[selected];
  if(portrait.getBoundingClientRect().top < header.offsetHeight){
    if(lenis) lenis.scrollTo(portrait,{duration:.72,offset:-18});
    else portrait.scrollIntoView();
  }
});
toggles.forEach(b=>b.onclick=()=>catalogue(directory.hidden));
$('.close-directory').onclick=()=>{
  catalogue(false);
  toggles[selected].focus({preventScroll:true});
  if(lenis) lenis.scrollTo($('.tree'),{duration:.6});else $('.tree').scrollIntoView();
};
search.oninput=()=>{page=0;showNames()};
all('[data-pager]').forEach(el=>el.onclick=()=>{page+=Number(el.dataset.pager);showNames()});
catalogue(false);

all('.join-name').forEach(button => {
  const label = button.textContent;
  const roll = document.createElement('span');
  roll.className = 'roll';
  const face = document.createElement('i');
  face.textContent = label;
  const copy = face.cloneNode(true);
  copy.setAttribute('aria-hidden','true');
  roll.append(face,copy);
  button.replaceChildren(roll);
});

function setPause(paused) {
  root.classList.toggle('paused',paused);
  playback.title = paused ? 'Включить анимацию' : 'Остановить анимацию';
  playback.setAttribute('aria-label',playback.title);
}
if (playback) {
  playback.onclick = () => setPause(!root.classList.contains('paused'));
  setPause(reduce.matches);
  reduce.addEventListener('change', () => setPause(reduce.matches));
}

const links = all('.navigation a');
const sections = links.map(a => $(a.hash));
const mountains = $('#mountains');
// Shuffle each set without repeating the last saying at the boundary.
function rotateSayings() {
  const box = $('.sayings');
  if (!box) return;
  const quotes = [...box.querySelectorAll('figure')];
  const key = 'yiquan.lastSaying';
  let previous, active, timer, visible = false, remaining = [];
  try { previous = Number(sessionStorage.getItem(key) ?? -1); } catch {}
  function advance() {
    if (!remaining.length) remaining = quotes.map((_, i) => i);
    const choices = remaining.filter(i => i !== previous);
    const next = choices[Math.floor(Math.random() * choices.length)];
    remaining.splice(remaining.indexOf(next), 1);
    previous = next;
    active = quotes[next];
    quotes.forEach(quote => {
      if (quote === active) quote.removeAttribute('aria-hidden');
      else quote.setAttribute('aria-hidden', 'true');
    });
    try { sessionStorage.setItem(key, next); } catch {}
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (!visible || document.hidden || reduce.matches || root.classList.contains('paused')) return;
    const words = active.querySelector('blockquote').textContent.trim().split(/\s+/).length;
    timer = setTimeout(advance, Math.max(8500, 2600 + words * 390));
  }
  if (quotes.length < 2) return;
  advance();
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .65;
    schedule();
  }, {threshold:.65}).observe(box);
  document.addEventListener('visibilitychange', schedule);
  playback.addEventListener('click', schedule);
  reduce.addEventListener('change', schedule);
}
rotateSayings();
const valley = $('.valley');
const mist = $('.mist');
const pagoda = $('.pagoda');
const pagodaPhoto = $('.pagoda img');
const schoolArchive = $('.school-archive');
const schoolPortrait = $('.school-portrait');
const schoolPhoto = $('.school-print');
const shot = $('.landscape'), copy = $('.hero-copy'), controls = $('.hero-tools');
const clamp = t=> Math.min(1,Math.max(0,t));
let queued = false, previous = -2, previousHero;
function onScroll() {
  const y = Math.max(0, window.scrollY);
  const height = hero?.offsetHeight || 0;
  const p = height ? clamp(y/height) : 1;
  const r = mountains?.getBoundingClientRect();
  const scene = pagoda.getBoundingClientRect();
  // Measure the static grid cell, never the translated figure.
  const portrait = !reduce.matches && schoolArchive?.getBoundingClientRect();
  const portraitCenter = portrait && (innerHeight + header.offsetHeight) / 2;
  const i = y + innerHeight >= document.body.scrollHeight - 3 ? sections.length - 1
    : sections.findLastIndex(section => {
      const threshold = section.id==='contacts' ? header.offsetHeight+68 : innerHeight*.42;
      return section.getBoundingClientRect().top <= threshold;
    });
  if (previous !== i) {
    links.forEach((link, index) => {
      if (index === i) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    previous = i;
  }
  header.classList.toggle('solid', p > .12);
  root.classList.toggle('resting', y >= height - 76 || document.hidden);
  const inView = r && r.bottom >= 0 && r.top <= innerHeight;
  mountains?.classList.toggle('in-view', inView && !document.hidden && !reduce.matches);
  if (!reduce.matches) {
    if (hero && p !== previousHero) {
      shot.style.transform = 'translate3d(0,'+ (p * 18) +'%,0)';
      copy.style.opacity = 1 - clamp(p*2.35);
      controls.style.opacity = 1 - clamp(p*3.1);
      copy.style.transform = 'translate3d(0,'+(-p*60)+'px,0)';
      previousHero = p;
    }
    if (inView) {
      const shift = ((innerHeight-r.top)/(innerHeight+r.height)-.5)*12;
      valley.style.transform='translate3d(0,'+shift+'%,0)';
      mist.style.transform='translate3d(0,'+shift*.82+'%,0)';
    }
    if (scene.bottom >= 0 && scene.top <= innerHeight) {
      const progress = (innerHeight-scene.top)/(innerHeight+scene.height);
      pagodaPhoto.style.transform='translate3d(0,'+((progress-.58)*12)+'%,0)';
    }
    if (portrait && portrait.bottom >= -60 && portrait.top <= innerHeight + 60) {
      // Concentrate the drift in the visible part of the scroll, easing at both ends.
      const span = Math.max(innerHeight, portrait.height) * .8;
      const t = clamp(.5 + (portraitCenter - portrait.top - portrait.height / 2) / span);
      const phase = t * t * (3 - 2 * t);
      const travel = Math.min(58, Math.max(28, innerWidth * .032));
      schoolPortrait.style.transform = 'translate3d(0,' + ((phase * 2 - 1) * travel) + 'px,0)';
      // Limit motion inside the frame to preserve the floor below the teacher's shoes.
      schoolPhoto.style.transform = 'translate3d(0,' + (phase * 2.2 - 2.7) + '%,0)';
    }
  } else if (previousHero !== undefined || pagodaPhoto.hasAttribute('style') || schoolPhoto.style.transform) {
    previousHero = undefined;
    shot?.removeAttribute('style');
    copy?.removeAttribute('style');
    controls?.removeAttribute('style');
    valley?.removeAttribute('style');
    mist?.removeAttribute('style');
    pagodaPhoto.removeAttribute('style');
    schoolPortrait.style.removeProperty('transform');
    schoolPhoto.style.removeProperty('transform');
  }
  const inactive = p > .32 && !reduce.matches;
  if (controls && controls.inert !== inactive) controls.inert = inactive;
  queued = false;
}
function requestScroll() {
  if (!queued) requestAnimationFrame(onScroll);
  queued = true;
}
window.addEventListener('scroll', requestScroll, {passive:true});
window.addEventListener('resize', requestScroll);
window.addEventListener('pageshow', requestScroll);
reduce.addEventListener('change',requestScroll);
document.addEventListener('visibilitychange',requestScroll);
onScroll();

// Keep the full-resolution photo until the first decoded film frame is playing.
// The same controller handles the pause button, offscreen state and tab changes.
(() => {
  const film = hero?.querySelector('.film');
  if (!film) return;
  const ring = playback.querySelector('.track-run');
  let progress = 0;
  let pending = false;
  let visible = false;
  const shouldPlay = () => visible && !document.hidden && !reduce.matches && !root.matches('.resting,.paused');
  function showPoster() {
    hero.classList.remove('has-film');
  }
  function sync() {
    if (!shouldPlay()) {
      film.pause();
      if (reduce.matches) showPoster();
      return;
    }
    if (pending || !film.paused || film.error) return;
    if (!film.hasAttribute('src')) {
      film.muted = true;
      film.src = short.matches && film.dataset.mobile ? film.dataset.mobile : film.dataset.src;
    }
    pending = true;
    film.play().catch(error => {
      if (error.name !== 'AbortError') showPoster();
    }).finally(() => { pending = false; });
  }
  film.addEventListener('playing', () => {
    if (!shouldPlay()) return film.pause();
    // A looping video may emit 'playing' again while a ripple is travelling.
    if (!hero.classList.contains('has-film')) hero.classList.add('has-film');
  });
  film.addEventListener('error', showPoster);
  film.addEventListener('timeupdate', () => {
    if (!Number.isFinite(film.duration) || !film.duration) return;
    const fraction = film.currentTime / film.duration;
    ring.classList.toggle('reset', fraction < progress);
    ring.style.setProperty('--remaining', 100 * (1 - fraction));
    progress = fraction;
  });
  new MutationObserver(sync).observe(root, {attributes:true, attributeFilter:['class']});
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(hero);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pageshow', sync);
  reduce.addEventListener('change', sync);
  sync();
})();
