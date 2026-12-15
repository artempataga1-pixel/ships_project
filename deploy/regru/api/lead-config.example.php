<?php
/* Настройки почты для заявок. Скопируйте файл в lead-config.php (рядом, в папке
   api на хостинге) и впишите значения — те же, что в Vercel → Environment
   Variables (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, LEAD_EMAIL_TO).

   Если SMTP не заполнить, письмо уйдёт через mail() хостинга — тогда
   lead_email_from лучше указать ящиком на домене сайта. */
return [
    // Получатели заявок через запятую — обязательно
    'lead_email_to' => 'site@shumskaya.pro',

    // SMTP (Яндекс 360: smtp.yandex.ru, порт 465, пароль приложения)
    'smtp_host' => 'smtp.yandex.ru',
    'smtp_port' => 465,
    'smtp_user' => 'site@shumskaya.pro',
    'smtp_pass' => '',

    // Отправитель (по умолчанию smtp_user; у Яндекса должен совпадать с ним)
    'lead_email_from' => '',
];
