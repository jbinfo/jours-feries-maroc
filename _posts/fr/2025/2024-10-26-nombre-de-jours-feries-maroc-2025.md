---
lang: fr
layout: post
year: 2025
holiday_link: anniversaire-de-la-marche-verte
title: >
    Nombre de jours fériés Maroc 2025
description: >
    Le Maroc, riche en traditions et en histoire, célèbre plusieurs jours fériés tout au long de l'année. Le nombre de jours fériés au Maroc est de 16, répartis entre fêtes religieuses et fêtes civiles.
permalink: /fr/feries/2025/:title:output_ext
image: nombre-de-jours-feries-maroc.webp
---
{%- assign feries = site.feries | where:"lang",page.lang | where:"visible_in_holidays_accordion",nil | sort: "startDate" -%}

Ci-dessous une description détaillée de chaque jour férié :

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
En conclusion, le nombre de [jours fériés au Maroc](/{{ page.lang }}/) reflète la richesse culturelle et historique du pays. Chaque fête, qu'elle soit religieuse ou civile, est une occasion de célébrer et de se souvenir des événements marquants de l'histoire marocaine.
