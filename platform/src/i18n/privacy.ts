import type { Locale } from './config'

/**
 * Privacy policy. It must describe what the site really does: change it together with the forms,
 * the email/SMS provider or any analytics. {company}, {phone} and {address} are filled in by the page.
 * A plain-language draft, not legal advice: the owner approves it before launch.
 */
type PrivacyDict = { title: string; updated: string; draft: string; intro: string; sections: { h: string; p?: string[]; list?: string[] }[] }

const en: PrivacyDict = {
  title: 'Privacy policy',
  updated: 'Last updated: December 31, 2026',
  draft: 'Draft: the owner has not approved this text yet.',
  intro: 'This page explains what information {company} ("Mila Auto", "we") collects on this website and what we do with it.',
  sections: [
    {
      h: 'What we collect',
      list: [
        'What you type into a request form: name, phone, email if you give it, VIN if you give it, your message and the part you ask about.',
        'Whether you agreed to receive text messages, and when.',
        'Technical data every website receives, such as your IP address and browser type. We use it to keep the site working and to stop spam.',
      ],
    },
    {
      h: 'How we use it',
      list: ['To answer your request and to sell or repair what you asked about.', 'To text you about your request, only if you agreed.', 'To protect the site from spam and abuse.', 'To keep the records the law requires.'],
    },
    {
      h: 'Text messages',
      p: [
        'We text you only if you tick the box in the form. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of purchase.',
        'We do not sell your phone number or your consent to receive texts, and we do not share them with third parties or affiliates for their marketing.',
      ],
    },
    {
      h: 'Who can see it',
      p: ['We do not sell your personal information. Our staff can see your request. Companies that run the site for us process it on our behalf: website hosting, database and file storage, email delivery and spam protection. We may also disclose information when the law requires it.'],
    },
    {
      h: 'Services of other companies',
      p: ['The site can show a Google map and use Cloudflare Turnstile to tell people from bots. These companies receive technical data such as your IP address, under their own privacy policies. Links to eBay and other sites lead to pages we do not control.'],
    },
    {
      h: 'Cookies and browser storage',
      p: ['We do not use advertising or analytics cookies. Your browser remembers whether you chose the light or dark theme. The spam protection and the map may set their own technical cookies.'],
    },
    {
      h: 'How long we keep it',
      p: ['We keep requests as long as we need them to serve you and to meet legal and accounting duties, then delete them.'],
    },
    {
      h: 'Your choices',
      p: ['Call us at {phone} to see, correct or delete the information you sent us. We may ask a question or two to make sure the request comes from you.'],
    },
    { h: 'Children', p: ['This site is not meant for children under 13, and we do not knowingly collect their information.'] },
    { h: 'Changes and contact', p: ['If we change this policy, we will update the date at the top of this page.', '{company}, {address}. Phone: {phone}.'] },
  ],
}

const es: PrivacyDict = {
  title: 'Política de privacidad',
  updated: 'Última actualización: 31 de diciembre de 2026',
  draft: 'Borrador: el propietario aún no ha aprobado este texto.',
  intro: 'Esta página explica qué información recopila {company} ("Mila Auto", "nosotros") en este sitio web y qué hacemos con ella.',
  sections: [
    {
      h: 'Qué recopilamos',
      list: [
        'Lo que usted escribe en un formulario: nombre, teléfono, correo y VIN si los indica, su mensaje y la pieza por la que pregunta.',
        'Si aceptó recibir mensajes de texto y cuándo.',
        'Datos técnicos que recibe cualquier sitio web, como su dirección IP y el tipo de navegador. Los usamos para que el sitio funcione y para frenar el spam.',
      ],
    },
    {
      h: 'Cómo la usamos',
      list: ['Para responder a su solicitud y vender o reparar lo que nos pidió.', 'Para enviarle mensajes de texto sobre su solicitud, solo si lo aceptó.', 'Para proteger el sitio contra spam y abusos.', 'Para conservar los registros que exige la ley.'],
    },
    {
      h: 'Mensajes de texto',
      p: [
        'Le enviamos mensajes solo si marca la casilla del formulario. La frecuencia varía. Pueden aplicarse tarifas de mensajes y datos. Responda STOP para cancelar o HELP para ayuda. El consentimiento no es condición de compra.',
        'No vendemos su número de teléfono ni su consentimiento para recibir mensajes, y no los compartimos con terceros ni afiliados para su marketing.',
      ],
    },
    {
      h: 'Quién puede verla',
      p: ['No vendemos su información personal. Nuestro personal puede ver su solicitud. Las empresas que hacen funcionar el sitio la procesan en nuestro nombre: alojamiento web, base de datos y archivos, envío de correo y protección contra spam. También podemos divulgar información cuando la ley lo exija.'],
    },
    {
      h: 'Servicios de otras empresas',
      p: ['El sitio puede mostrar un mapa de Google y usar Cloudflare Turnstile para distinguir a las personas de los robots. Estas empresas reciben datos técnicos, como su dirección IP, según sus propias políticas de privacidad. Los enlaces a eBay y otros sitios llevan a páginas que no controlamos.'],
    },
    {
      h: 'Cookies y almacenamiento del navegador',
      p: ['No usamos cookies de publicidad ni de análisis. Su navegador recuerda si eligió el tema claro u oscuro. La protección contra spam y el mapa pueden usar sus propias cookies técnicas.'],
    },
    {
      h: 'Cuánto tiempo la guardamos',
      p: ['Guardamos las solicitudes mientras las necesitemos para atenderle y cumplir obligaciones legales y contables; después las eliminamos.'],
    },
    {
      h: 'Sus opciones',
      p: ['Llámenos al {phone} para ver, corregir o eliminar la información que nos envió. Podemos hacerle una o dos preguntas para confirmar que la solicitud es suya.'],
    },
    { h: 'Menores', p: ['Este sitio no está dirigido a menores de 13 años y no recopilamos su información a sabiendas.'] },
    { h: 'Cambios y contacto', p: ['Si cambiamos esta política, actualizaremos la fecha al inicio de esta página.', '{company}, {address}. Teléfono: {phone}.'] },
  ],
}

const ru: PrivacyDict = {
  title: 'Политика конфиденциальности',
  updated: 'Обновлено: 31 декабря 2026',
  draft: 'Черновик: владелец ещё не утвердил этот текст.',
  intro: 'Здесь описано, какие данные {company} («Mila Auto», «мы») получает на этом сайте и что с ними делает.',
  sections: [
    {
      h: 'Что мы получаем',
      list: [
        'То, что вы пишете в форме: имя, телефон, почту и VIN, если вы их указали, сообщение и запчасть, о которой спрашиваете.',
        'Согласились ли вы получать SMS и когда.',
        'Технические данные, которые получает любой сайт, например IP-адрес и тип браузера. Они нужны для работы сайта и защиты от спама.',
      ],
    },
    {
      h: 'Как мы их используем',
      list: ['Чтобы ответить на заявку и продать или отремонтировать то, о чём вы просили.', 'Чтобы писать вам SMS о заявке, только если вы согласились.', 'Чтобы защищать сайт от спама и злоупотреблений.', 'Чтобы хранить записи, которых требует закон.'],
    },
    {
      h: 'SMS',
      p: [
        'Мы пишем SMS, только если вы отметили галочку в форме. Частота сообщений разная. Может взиматься плата оператора. Ответьте STOP для отписки или HELP для помощи. Согласие не является условием покупки.',
        'Мы не продаём ваш номер и ваше согласие на SMS и не передаём их третьим лицам или партнёрам для их рекламы.',
      ],
    },
    {
      h: 'Кто их видит',
      p: ['Мы не продаём ваши личные данные. Заявку видят наши сотрудники. По нашему поручению данные обрабатывают компании, которые обеспечивают работу сайта: хостинг, база данных и хранение файлов, отправка почты, защита от спама. Мы также можем раскрыть данные, если этого требует закон.'],
    },
    {
      h: 'Сервисы других компаний',
      p: ['На сайте может быть карта Google и проверка Cloudflare Turnstile, которая отличает людей от роботов. Эти компании получают технические данные, например IP-адрес, по своим правилам. Ссылки на eBay и другие сайты ведут на страницы, которыми мы не управляем.'],
    },
    {
      h: 'Cookies и память браузера',
      p: ['Мы не используем рекламные и аналитические cookies. Браузер запоминает, светлую или тёмную тему вы выбрали. Защита от спама и карта могут ставить свои технические cookies.'],
    },
    {
      h: 'Сколько мы их храним',
      p: ['Мы храним заявки, пока они нужны для работы с вами и для требований закона и бухгалтерии, затем удаляем.'],
    },
    {
      h: 'Ваши права',
      p: ['Позвоните нам по номеру {phone}, чтобы узнать, исправить или удалить данные, которые вы отправили. Мы можем задать пару вопросов, чтобы убедиться, что это вы.'],
    },
    { h: 'Дети', p: ['Сайт не предназначен для детей младше 13 лет, и мы не собираем их данные намеренно.'] },
    { h: 'Изменения и контакты', p: ['Если политика изменится, мы обновим дату вверху страницы.', '{company}, {address}. Телефон: {phone}.'] },
  ],
}

const dicts: Record<Locale, PrivacyDict> = { en, es, ru }
export const getPrivacyDict = (l: Locale): PrivacyDict => dicts[l] ?? dicts.en
