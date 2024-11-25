---
lang: ar
layout: post
year: 2025
holiday_link: anniversaire-de-la-marche-verte
title: >
    عدد أيام العطل الرسمية في المغرب 2025
description: >
    يحتفل المغرب، الغني بالتقاليد والتاريخ، بعدة أيام عطلة رسمية على مدار السنة. يبلغ عدد أيام العطل الرسمية في المغرب 16 يومًا سنة 2025، موزعة بين الأعياد الدينية والمدنية.
permalink: /ar/feries/2025/:title:output_ext
image: nombre-de-jours-feries-maroc.webp
---

{%- assign feries = site.feries | where:"lang",page.lang | where:"visible_in_holidays_accordion",nil | sort: "startDate" -%}

إليكم وصفًا مفصلًا لكل عطلة:

<ol class="list-group list-group-numbered px-3">
{% for item in feries %}
{% assign itemYear = item.startDate | date: "%Y" | plus: 0 %}
{% if itemYear == page.year %}
    <li class="list-group-item bg-transparent border-0">
        <a href="{{ item.url }}" title="{{ item.title | remove: '-' | strip }}"><strong>{{ item.title | remove: '-' | strip }}</strong></a> <time datetime="{{ item.startDate }}">({{ item.startDate | date: "%d / %m / %Y" }})</time>
        <p class="fw-light">{{ item.description }}</p>
    </li>  
{% endif %}
{% endfor %}
</ol>

في الختام، يعكس عدد [أيام العطل الرسمية في المغرب](/{{ page.lang }}/) التراث الثقافي والتاريخي الغني للبلاد. كل عطلة، سواء كانت دينية أو مدنية، هي فرصة للاحتفال وتذكر الأحداث الهامة في تاريخ المغرب.