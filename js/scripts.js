// Clicks on the links with data-track (block of the calendar), counted in Google Analytics
document.addEventListener('click', function (event) {
    const link = event.target.closest('[data-track]');
    if (link && window.gtag) {
        window.gtag('event', 'calendar_button', { button: link.dataset.track });
    }
});

/*!
* Start Bootstrap - New Age v6.0.7 (https://startbootstrap.com/theme/new-age)
* Copyright 2013-2023 Start Bootstrap
* Licensed under MIT (https://github.com/StartBootstrap/startbootstrap-new-age/blob/master/LICENSE)
*/
//
// Scripts
// 

window.onload = function () {
    $(function() {
        // Search input
        $('form[role="search"] input').val((new URL(location.href)).searchParams.get('q'));
        $('button.btn-search').on('click', function() {
            $('form[role="search"] input').focus();
        });

        if (typeof displayNotFoundMessage !== 'undefined' && $.isFunction(displayNotFoundMessage)) {
            displayNotFoundMessage();
        }

        // Activate Bootstrap scrollspy on the main nav element
        const mainNav = document.body.querySelector('#mainNav');
        if (mainNav) {
            new bootstrap.ScrollSpy(document.body, {
                target: '#mainNav',
                offset: 74,
            });
        };
    
        // Collapse responsive navbar when toggler is visible
        const navbarToggler = document.body.querySelector('.navbar-toggler');
        const responsiveNavItems = [].slice.call(
            document.querySelectorAll('#navbarResponsive .nav-link:not(.dropdown-toggle)')
        );
        responsiveNavItems.map(function (responsiveNavItem) {
            responsiveNavItem.addEventListener('click', () => {
                if (window.getComputedStyle(navbarToggler).display !== 'none') {
                    navbarToggler.click();
                }
            });
        });
    
        // School links can point to the current page: close the mobile panel so that the school is visible
        document.querySelectorAll('.school-menu a.dropdown-item').forEach(function (item) {
            item.addEventListener('click', () => {
                const panel = bootstrap.Offcanvas.getInstance(document.querySelector('#navbarResponsive'));
                if (panel) {
                    panel.hide();
                }
            });
        });

        // Sub menus of the header: one open at a time. With a mouse on a computer they open when the mouse is on their title
        const subMenus = [].slice.call(document.querySelectorAll('.sub-menu')), wideScreen = window.matchMedia('(min-width: 992px)');
        const isRtl = document.documentElement.dir === 'rtl';
        let subMenuTimer = null;
        subMenus.forEach(function (subMenu) {
            const summary = subMenu.querySelector('summary');
            let withMouse = false;
            subMenu.addEventListener('toggle', function () {
                subMenu.classList.remove('is-back');
                if (!subMenu.open) {
                    return;
                }
                subMenus.forEach(function (other) { if (other !== subMenu) { other.open = false; } });
                const box = subMenu.querySelector('ul').getBoundingClientRect();
                subMenu.classList.toggle('is-back', wideScreen.matches && box.width > 0 && (box.right > document.documentElement.clientWidth || box.left < 0));
            });
            subMenu.addEventListener('pointerenter', function (event) {
                withMouse = event.pointerType === 'mouse' && wideScreen.matches;
                if (!withMouse) {
                    return;
                }
                // A short wait when another one is open: the mouse may only pass here on its way to a link
                clearTimeout(subMenuTimer);
                subMenuTimer = setTimeout(function () { subMenu.open = true; }, subMenus.some(function (other) { return other.open; }) ? 160 : 0);
            });
            subMenu.addEventListener('pointerleave', function () { withMouse = false; clearTimeout(subMenuTimer); });
            summary.addEventListener('click', function (event) {
                // The click must not close the whole menu, nor the sub menu that the mouse has just opened
                event.stopPropagation();
                if (withMouse && event.detail) {
                    event.preventDefault();
                    subMenu.open = true;
                }
            });
            // Keyboard: the arrow towards the sub menu enters it, the other one comes back
            subMenu.addEventListener('keydown', function (event) {
                const enter = event.key === (isRtl ? 'ArrowLeft' : 'ArrowRight'), leave = event.key === (isRtl ? 'ArrowRight' : 'ArrowLeft');
                if (enter && event.target === summary) {
                    event.preventDefault();
                    subMenu.open = true;
                    subMenu.querySelector('a').focus();
                } else if (leave && event.target !== summary) {
                    event.preventDefault();
                    summary.focus();
                    subMenu.open = false;
                }
            });
        });
        // When the menu closes, only the sub menu of the current page stays open for the next time
        if (subMenus.length) {
            subMenus[0].closest('.dropdown').addEventListener('hidden.bs.dropdown', function () {
                subMenus.forEach(function (subMenu) { subMenu.open = !!subMenu.querySelector('[aria-current]'); });
            });
        }

        // Tooltip of a day of the calendar. It stays open while the mouse is on the day or on the
        // tooltip itself, so that the name of the holiday can be clicked.
        const dayTooltip = {
            day: null,
            timer: null,
            open: function (day, events) {
                clearTimeout(this.timer);
                if (this.day === day) {
                    return;
                }
                this.close();
                this.day = day;
                const content = $('<div>').append(events.map(function (event) {
                    return $('<div class="event-tooltip-content">').append(
                        $('<div class="event-name">').append($('<a class="fw-bold">').attr('href', event.url).text(event.name)),
                        $('<div class="event-description small">').text(event.description)
                    )[0];
                }))[0];
                const popover = new bootstrap.Popover(day, { trigger: 'manual', container: 'body', html: true, content: content });
                popover.show();
                $('#' + day.getAttribute('aria-describedby'))
                    .on('mouseenter', () => clearTimeout(this.timer))
                    .on('mouseleave', () => this.closeSoon());
            },
            // The short wait lets the mouse cross the space between the day and the tooltip
            closeSoon: function () {
                clearTimeout(this.timer);
                this.timer = setTimeout(() => this.close(), 200);
            },
            close: function () {
                const popover = this.day && bootstrap.Popover.getInstance(this.day);
                if (popover) {
                    popover.dispose();
                }
                this.day = null;
            }
        };

        if (holidays.length > 0) {
            Calendar.colors = ['#83CDFB', '#9CB703', '#F5BB00', '#FF8A7A', '#B56CE2', '#45A597'];
            let currentYear = new Date().getFullYear();
            calendar = new Calendar('.calendar', {
                dataSource: holidays,
                language: document.documentElement.lang,
                style: 'background',
                displayHeader: false,
                minDate: new Date(calendarYear, 0, 1),
                maxDate: new Date(calendarYear + 1, 11, 31),
                yearChanged: function(e) {
                    $('.holidays-cards').addClass('d-none');
                    $('#holidays_' + e.currentYear).removeClass('d-none');
                },
                mouseOnDay: function(e) {
                    if (e.events.length > 0) {
                        dayTooltip.open(e.element, e.events);
                    }
                },
                mouseOutDay: function(e) {
                    dayTooltip.closeSoon();
                },
                renderEnd: function(e) {
                    if (e.currentYear == currentYear) {
                        let currentMonth = new Date().getMonth();
                        let currentDay = new Date().getDate();
                        $('div.month-container[data-month-id="'+ currentMonth +'"]')
                            .css('border', '1px solid #dee2e6')
                            .find('td')
                            .each(function() {
                                if (currentDay == $(this).text()) {
                                    $(this).css('border', '1px solid #060606')
                                        .css('font-weight', 'bold')
                                    ;
                                }
                            });
                    }

                    if (e.calendar.options.language == 'ar') {
                        $(e.target).find('.calendar-header').attr('dir', 'rtl');
                        $(e.target).find('.months-container').attr('dir', 'rtl');
                    }

                    $(e.target).removeClass('d-none');
                }
            });
    
            calendar.setYear(calendarYear);
        }
    });    
};