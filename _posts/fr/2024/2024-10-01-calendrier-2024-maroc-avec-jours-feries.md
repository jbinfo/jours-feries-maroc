---
lang: fr
layout: default
title: Calendrier 2024 Maroc avec jours fériés
description: >
    Consultez le calendrier 2024 du Maroc avec tous les jours fériés et fêtes nationales. Découvrez les dates importantes pour planifier vos vacances et événements au Maroc en toute simplicité.
permalink: /fr/feries/2024/:title:output_ext
include_calendar: true
visible_in_holidays_accordion: false
include_holidays_accordion: true
image: public-holidays-morocco.jpeg
holidays_years: 
    - 2024
---
<h1 class="titre my-4 mt-4 mt-lg-5">{{ page.title }}</h1>
{%- include next_holiday.html -%}
<div data-provide="calendar" class="calendar d-none"></div>
{%- include holidays_cardgroup.html include_holidays_accordion=page.include_holidays_accordion years=page.holidays_years -%}
