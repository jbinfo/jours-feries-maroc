---
lang: en
layout: post
year: 2025
holiday_link: anniversaire-de-la-marche-verte
title: >
    Number of Public Holidays in Morocco 2025
description: >
    Morocco, rich in traditions and history, celebrates several public holidays throughout the year. The number of public holidays in Morocco is 16, divided between religious and civil holidays.
permalink: /en/feries/2025/:title:output_ext
image: nombre-de-jours-feries-maroc.webp
---
{%- assign feries = site.feries | where:"lang",page.lang | where:"visible_in_holidays_accordion",nil | sort: "startDate" -%}

Below is a detailed description of each holiday:

<ol class="list-group list-group-numbered px-3">
{% for item in feries %}
{% assign itemYear = item.startDate | date: "%Y" | plus: 0 %}
{% if itemYear == page.year %}
    <li class="list-group-item bg-transparent border-0">
        <a href="{{ item.url }}" title="{{ item.title | remove: '-' | strip }}"><strong>{{ item.title | remove: '-' | strip }}</strong></a> <time datetime="{{ item.startDate }}">({{ item.startDate | date: "%b %d, %Y" }})</time>
        <p class="fw-light">{{ item.description }}</p>
    </li>  
{% endif %}
{% endfor %}
</ol>

In conclusion, the number of [public holidays in Morocco](/{{ page.lang }}/) reflects the country's rich cultural and historical heritage. Each holiday, whether religious or civil, is an opportunity to celebrate and remember significant events in Moroccan history.