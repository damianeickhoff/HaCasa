---
title: HaCasa Nova
template: home.html
hide:
  - navigation
  - toc
  - footer
---

<ul class="hc-facts">
  <li><b>One JavaScript file</b><span>No button-card, card-mod or layout-card.</span></li>
  <li><b>No YAML, no templates</b><span>Every setting lives in the panel, next to your page.</span></li>
  <li><b>Rooms build themselves</b><span>Straight from your Home Assistant areas.</span></li>
  <li><b>Free and open source</b><span>MIT licence, built in the open on GitHub.</span></li>
</ul>

<h2 class="hc-display">A calm home view, and a page for every room.</h2>
<p class="hc-lead">Everything below works the moment it is installed.</p>

<div class="hc-bento">
  <a class="hc-tile hc-tile--photo" href="photos/">
    <img src="assets/home/room.jpg" alt="" loading="lazy">
    <span class="hc-tile__text"><b>Living photos</b>Add a lights-on photo and it fades in when a lamp turns on. Or pick a live landscape.</span>
  </a>
  <a class="hc-tile hc-tile--peach" href="extras/">
    <span class="hc-tile__text"><b>Every card has a popup</b>Dimmers, colours, history and settings.</span>
    <img src="assets/home/popup-light.jpg" alt="" loading="lazy">
  </a>
  <a class="hc-tile" href="pages/">
    <span class="hc-tile__text"><b>Pages built in</b>Library, music, photos, security, energy, sensors and more.</span>
    <img src="assets/home/pages.jpg" alt="" loading="lazy">
  </a>
  <a class="hc-tile" href="settings/">
    <span class="hc-tile__text"><b>Set up in the panel</b>You see every change as you make it. Everyone has their own dashboard.</span>
    <img src="assets/home/settings.jpg" alt="" loading="lazy">
  </a>
  <a class="hc-tile hc-tile--dark" href="best-experience/">
    <span class="hc-tile__text"><b>Phones and wall tablets</b>The same panel, laid out for each screen.</span>
    <img src="assets/home/phones.jpg" alt="" loading="lazy">
  </a>
</div>

<section id="demo" class="hc-demo" markdown>

<h2 class="hc-display">See it in 40 seconds.</h2>

<video controls muted loop playsinline preload="metadata" poster="assets/screenshots/home.png">
  <source src="assets/demo/hacasa-nova-demo.mp4" type="video/mp4">
</video>

</section>

<section class="hc-steps">
  <div class="hc-steps__intro">
    <h2 class="hc-display">Up and running in three steps.</h2>
    <p>Home Assistant 2024.4 or newer. Try it next to your current dashboard first: nothing gets replaced.</p>
    <a href="installation/">Read the full installation guide →</a>
  </div>
  <ol class="hc-steps__list">
    <li><span>01</span><div><b>Download from the Marketplace</b><p>Settings → Marketplace → search for HaCasa Nova → Download.</p></div></li>
    <li><span>02</span><div><b>Add it as a panel or a card</b><pre><code>type: custom:hacasa-nova-card</code></pre></div></li>
    <li><span>03</span><div><b>Follow the short setup</b><p>Your look, rooms and background, and you see every choice right away.</p></div></li>
  </ol>
</section>

<div class="hc-story" markdown>

<div markdown>

## What it is

HaCasa Nova is a full-screen panel for [Home Assistant](https://www.home-assistant.io/). It turns your **areas** into rooms, each with its own photo and a strip of cards, and puts a calm home view in front of them: greeting, weather, what needs attention, and the things you use every day.

It is a single JavaScript file. There is no YAML dashboard to maintain and nothing else to install. Add a device to an area in Home Assistant and it shows up in the right room by itself.

</div>

<div markdown>

## Why "Nova"?

The original **HaCasa** was a button-card dashboard that grew to almost 500 stars on GitHub before it was archived in 2025. *Casa nova* means "new house", and a nova is an old star that suddenly shines again. That is what this is: HaCasa, rebuilt from scratch on the beautiful [Homio](https://github.com/iamtherufus/Homio) design by **iamtherufus**.

</div>

</div>

<a class="hc-promo" href="roadmap/">
  <span class="hc-promo__icon" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9h16l-1 11H5Z"/><path d="M8 9V7a4 4 0 0 1 8 0v2"/></svg></span>
  <span class="hc-promo__text"><span class="hc-eyebrow">On the roadmap</span><b>A card marketplace, right inside the panel</b>Share your own cards, and add other people's with a tap.</span>
  <span class="hc-promo__link">See the roadmap →</span>
</a>

<h2 class="hc-display">Where next</h2>

<div class="hc-links-grid">
  <a href="installation/"><b>Installation</b><span>The Marketplace, then a sidebar panel or a dashboard card</span></a>
  <a href="first-run/"><b>First run</b><span>The setup, step by step</span></a>
  <a href="best-experience/"><b>Best experience</b><span>Start page, hidden sidebar, wall tablets</span></a>
  <a href="cards/"><b>Cards</b><span>What every card does and how to change it</span></a>
  <a href="settings/"><b>Settings</b><span>Next to your page, per person, with a way back</span></a>
  <a href="troubleshooting/"><b>Troubleshooting</b><span>When something does not look right</span></a>
</div>
