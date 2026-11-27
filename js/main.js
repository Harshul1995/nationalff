/* Site behaviour. Every library call is guarded, so a page that does not load a plugin never throws. */
jQuery(document).ready(function ($) {
  'use strict';
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var nativeSmooth = 'scrollBehavior' in document.documentElement.style;

  function scrollToY(y) {
    if (nativeSmooth) window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
    else $('html, body').animate({ scrollTop: y }, reduceMotion ? 0 : 800, $.easing && $.easing.easeInOutExpo ? 'easeInOutExpo' : 'swing');
  }

  // Back to top button + header state: one scroll handler, throttled with requestAnimationFrame
  var btnOn = false, tick = false;
  function onScroll() {
    tick = false;
    var on = (window.pageYOffset || document.documentElement.scrollTop) > 100;
    if (on !== btnOn) { btnOn = on; $('.back-to-top').stop(true, true)[on ? 'fadeIn' : 'fadeOut'](250); $('#header').toggleClass('header-scrolled', on); }
  }
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  $('.back-to-top').click(function () { scrollToY(0); return false; });

  // Scroll animations (skipped for people who prefer reduced motion)
  if (typeof WOW !== 'undefined' && !reduceMotion) new WOW({ mobile: false, offset: 60 }).init();

  // Desktop navigation
  if ($.fn.superfish) $('.nav-menu').superfish({ animation: { opacity: 'show' }, speed: 400 });

  // Mobile navigation (accessible: announces its state, closes with Escape or a tap outside)
  if ($('#nav-menu-container').length) {
    var $mobile_nav = $('#nav-menu-container').clone().prop({ id: 'mobile-nav' });
    $mobile_nav.find('> ul').attr({ 'class': '', 'id': '' });
    $('body').append($mobile_nav);
    $('body').prepend('<button type="button" id="mobile-nav-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-nav"><i class="fa fa-bars" aria-hidden="true"></i></button>');
    $('body').append('<div id="mobile-body-overly"></div>');
    $('#mobile-nav').find('.menu-has-children').prepend('<i class="fa fa-chevron-down"></i>');

    var setNav = function (open) {
      var isOpen = $('body').hasClass('mobile-nav-active');
      if (open === isOpen) return;
      $('body').toggleClass('mobile-nav-active', open);
      $('#mobile-nav-toggle i').toggleClass('fa-times', open).toggleClass('fa-bars', !open);
      $('#mobile-nav-toggle').attr({ 'aria-expanded': open ? 'true' : 'false', 'aria-label': open ? 'Close menu' : 'Open menu' });
      if (open) $('#mobile-body-overly').show(); else $('#mobile-body-overly').fadeOut();
    };
    $(document).on('click', '.menu-has-children i', function () {
      $(this).next().toggleClass('menu-item-active');
      $(this).nextAll('ul').eq(0).slideToggle();
      $(this).toggleClass('fa-chevron-up fa-chevron-down');
    });
    $(document).on('click', '#mobile-nav-toggle', function () { setNav(!$('body').hasClass('mobile-nav-active')); });
    $(document).click(function (e) {
      var container = $('#mobile-nav, #mobile-nav-toggle');
      if (!container.is(e.target) && container.has(e.target).length === 0) setNav(false);
    });
    $(document).on('keydown', function (e) { if (e.key === 'Escape' || e.keyCode === 27) { if ($('body').hasClass('mobile-nav-active')) { setNav(false); $('#mobile-nav-toggle').focus(); } } });
    window.nrhCloseNav = function () { setNav(false); };
  } else if ($('#mobile-nav, #mobile-nav-toggle').length) {
    $('#mobile-nav, #mobile-nav-toggle').hide();
  }

  // Smooth scroll for the menu and for links with the .scrollto class
  $('.nav-menu a, #mobile-nav a, .scrollto').on('click', function () {
    if (location.pathname.replace(/^\//, '') == this.pathname.replace(/^\//, '') && location.hostname == this.hostname) {
      var target = $(this.hash);
      if (target.length) {
        var top_space = 0;
        if ($('#header').length) { top_space = $('#header').outerHeight(); if (!$('#header').hasClass('header-fixed')) top_space = top_space - 20; }
        scrollToY(target.offset().top - top_space);
        if ($(this).parents('.nav-menu').length) { $('.nav-menu .menu-active').removeClass('menu-active'); $(this).closest('li').addClass('menu-active'); }
        if (window.nrhCloseNav) window.nrhCloseNav();
        // keyboard / screen-reader users land on the section they chose
        if (!target.attr('tabindex')) target.attr('tabindex', '-1');
        try { target[0].focus({ preventScroll: true }); } catch (err) { /* old browser */ }
        return false;
      }
    }
  });

  // Coming back with the browser's Back button restores the page exactly as it was left: never bring the menu back open
  window.addEventListener('pageshow', function (e) { if (e.persisted && window.nrhCloseNav) window.nrhCloseNav(); });

  // Intro carousel: the picture itself is part of the page (fast to discover, responsive); only the indicators are built here
  var introCarousel = $('.carousel'), introCarouselIndicators = $('.carousel-indicators');
  introCarousel.find('.carousel-inner').children('.carousel-item').each(function (index) {
    introCarouselIndicators.append("<li data-target='#introCarousel' data-slide-to='" + index + "'" + (index === 0 ? " class='active'" : '') + '></li>');
  });
  if (reduceMotion) introCarousel.attr('data-interval', 'false');
  if ($.fn.swipe && $.fn.carousel && introCarousel.length) {
    introCarousel.swipe({
      swipe: function (event, direction) {
        if (direction == 'left') $(this).carousel('next');
        if (direction == 'right') $(this).carousel('prev');
      },
      allowPageScroll: 'vertical'
    });
  }
  // The first hero image is loaded straight away; once the page is idle, fetch the others so slide changes never show a blank frame
  $(window).on('load', function () {
    setTimeout(function () { $('#intro img[loading="lazy"]').attr('loading', 'eager'); }, 800);
  });

  // Skills section
  if ($.fn.waypoint && $('#skills').length) {
    $('#skills').waypoint(function () {
      $('.progress .progress-bar').each(function () { $(this).css('width', $(this).attr('aria-valuenow') + '%'); });
    }, { offset: '80%' });
  }

  // Counters (Facts section)
  if ($.fn.counterUp && $('[data-toggle="counter-up"]').length) {
    $('[data-toggle="counter-up"]').counterUp({ delay: 10, time: reduceMotion ? 1 : 1000 });
  }

  // Product grid (Isotope)
  if ($.fn.isotope && $('.portfolio-container').length) {
    var portfolioIsotope = $('.portfolio-container').isotope({ itemSelector: '.portfolio-item', layoutMode: 'fitRows' });
    $('#portfolio-flters li').on('click', function () {
      $('#portfolio-flters li').removeClass('filter-active');
      $(this).addClass('filter-active');
      portfolioIsotope.isotope({ filter: $(this).data('filter') });
    });
  }

  // Carousels (Owl)
  if ($.fn.owlCarousel) {
    $('.clients-carousel').owlCarousel({ autoplay: !reduceMotion, autoplayHoverPause: true, dots: true, loop: true, responsive: { 0: { items: 2 }, 768: { items: 4 }, 900: { items: 6 } } });
    $('.testimonials-carousel').owlCarousel({ autoplay: !reduceMotion, autoplayHoverPause: true, dots: true, loop: true, items: 1 });
  }
});
