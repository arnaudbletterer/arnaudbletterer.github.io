---
theme: nimbledeck
ndVariant: plain
ndMotion: fade-up
routerMode: hash
title: Arnaud Bletterer, resume
titleTemplate: "%s"
seoMeta:
  description: "Expert Research Engineer: computer graphics, geometry processing and machine learning, from research to shipped software."
  ogTitle: "Arnaud Bletterer, resume"
  ogDescription: "Expert Research Engineer: computer graphics, geometry processing and machine learning, from research to shipped software."
  ogImage: "https://arnaudbletterer.github.io/media/og/resume.png"
  twitterCard: summary_large_image
layout: full
class: ab-stage
---

<div class="opening">
<div class="who"><Avatar :size="190" /><div>
<div class="name">Arnaud Bletterer</div>
<div class="role-line">Expert Research Engineer at Quartier Latin</div>
<div class="fields">Computer Graphics, Image/Geometry processing, Machine learning</div>
</div></div>
<Contact />
<ul class="facts">
<li><b>12 years</b>bridging exploration and industrialization</li>
<li><b>Team of up to 7</b>researchers led and mentored at once</li>
<li><b>PhD</b>in Automatic, Signal and Image Processing, 2018</li>
<li><b>Clinical studies</b>using an industrialized 3D reconstruction</li>
</ul>
</div>

---
layout: full
---

<div class="page">
<header><div class="title">Profile</div></header>
<main>
<p class="lead">I am a curious research engineer and leader with a 12-year track record of bridging the gap between exploration and industrialization.</p>
<p>I possess a particular proficiency in identifying and implementing practical, production-ready solutions to complex real-world challenges, with an Occam's razor perspective as often as possible.</p>
<p>My core philosophy is that research and development must remain directly aligned with final software deliverables, ensuring a seamless and rapid transition from innovation to commercial implementation.</p>
</main>
</div>

---
layout: full
class: ab-stage
---

<div class="quote">
<p class="quote-head">On the shoulders<br>of <em>giants</em>.</p>
<blockquote>Bernard of Chartres used to compare us to dwarfs perched on the shoulders of giants. He pointed out that we see more and farther than our predecessors, not because we have keener vision or greater height, but because we are lifted up and borne aloft on their gigantic stature.</blockquote>
<div class="by">Bernard of Chartres, recorded by John of Salisbury in <i>Metalogicon</i>, 1159</div>
</div>

---
layout: full
---

<div class="page">
<header><div class="title">Career</div></header>
<main>
<ol class="timeline"><li><span class="year">2014</span><b>Ph.D Student</b><span>I3S Laboratory / Cintoo</span></li><li><span class="year">2018</span><b>Research Engineer</b><span>QuantifiCare</span></li><li><span class="year">2023</span><b>Research Team Leader</b><span>Quartier Latin &amp; QuantifiCare</span></li><li><span class="year">2026</span><b>Expert Research Engineer</b><span>Quartier Latin</span></li></ol>
</main>
</div>

---
layout: full
---

<div class="page">
<header><div class="title">Employment</div></header>
<main>
<section class="role"><div class="role-head"><b>Expert Research Engineer</b><span class="when">Since July 2026</span></div><p class="org">Quartier Latin</p><ul><li>Leading core technical research and algorithm design for advanced computer vision and geometry processing systems.</li><li>Architecting high-performance pipelines to deploy research prototypes into production-ready software modules.</li></ul></section><section class="role"><div class="role-head"><b>Research Team Leader &amp; Research Engineer</b><span class="when">March 2023 - June 2026</span></div><p class="org">Quartier Latin (Since January 2026, spin-off of QuantifiCare) &amp; QuantifiCare (March 2023 - December 2025)</p><ul><li>Led and mentored a team of up to 7 researchers, aligning activities with production deliverables.</li><li>Professionalized workflows by introducing automated validation pipelines for image processing and AI.</li><li>Supervised clinical research, co-authoring publications on acne grading (2024) and vitiligo assessment (2025).</li></ul></section>
</main>
</div>

---
layout: full
---

<div class="page">
<header><div class="title">Employment</div></header>
<main>
<section class="role"><div class="role-head"><b>Research Engineer</b><span class="when">December 2018 - March 2023</span></div><p class="org">QuantifiCare</p><ul><li>Developed, validated and industrialized automated 3D reconstruction of human body parts for use in clinical studies, robust to camera decalibration and acquisition errors, with fewer constraints on users.</li><li>Exchanged regularly with development teams to integrate innovative methods and ensure seamless coherence with final software deliverables.</li></ul></section><section class="role"><div class="role-head"><b>PhD Student</b><span class="when">October 2014 - December 2018</span></div><p class="org">I3S Laboratory / Cintoo</p><ul><li>Researched and developed novel algorithms for the compression and out-of-core resampling of massive terrestrial LiDAR point clouds.</li><li>Author of the thesis: <a href="https://theses.hal.science/tel-02099777" target="_blank">A graph-based approach for modeling and processing gigantic point clouds from terrestrial LiDAR acquisitions</a> (in French).</li></ul></section>
</main>
</div>

---
layout: full
---

<div class="page">
<header><div class="title">Gigantic point clouds</div><p class="note">Ph.D work, 2014 to 2018</p></header>
<main>
<div class="video"><Clip src="/media/eim-ya-kyaung.mp4" fit="cover" /></div>
<p class="cap">Part of <i>Eim Ya Kyaung</i> resampled (2.9% of the 1.3 billion original points remaining) and reconstructed using Boltcheva and Lévy (2017). Acquisition courtesy of the CyArk/Google Open Heritage Program.</p>
</main>
</div>

---
layout: full
---

<div class="page">
<header><div class="title">From temple to brick</div><p class="note">A whole temple site, one monument and its courtyard, then single bricks. Figure from my PhD thesis. Acquisition courtesy of the CyArk/Google Open Heritage Program.</p></header>
<main>
<img class="figure" :src="scales" alt="A scanned temple site shown at three scales: the whole site, one monument and its courtyard, and the individual bricks as evenly spread points" />
</main>
</div>

<script setup>
import scales from './assets/scan-scales.webp'
</script>

---
layout: full
---

<div class="page">
<header><div class="title">Skills</div></header>
<main>
<dl><div><dt>Computer Vision</dt><dd>OpenCV</dd></div><div><dt>3D & Geometry</dt><dd>MeshLab, libigl</dd></div><div><dt>Machine Learning</dt><dd>PyTorch, scikit-learn</dd></div><div><dt>Rendering</dt><dd>OpenGL, WebGL</dd></div><div><dt>Languages</dt><dd>Python, C++</dd></div><div><dt>Dev & Ops</dt><dd>Git, GitLab, Docker, VS Code, Linux</dd></div><div><dt>Spoken</dt><dd>French native, English professional use, German school level, Russian beginner</dd></div></dl>
</main>
</div>

---
layout: full
---

<div class="page">
<header><div class="title">Education</div></header>
<main>
<dl><div><dt>2018</dt><dd>PhD in Automatic, Signal and Image Processing, Université Côte d'Azur</dd></div><div><dt>2014</dt><dd>Master in Computer Science, Université de Strasbourg</dd></div><div><dt>2012</dt><dd>Bachelor in Computer Science, Université de Strasbourg</dd></div></dl>
<div class="subtitle">Outside work</div>
<p>Doing photography (you can find some of my work <a href="https://sceyonara.abletterer.synology.me/" target="_blank">here</a> and <a href="https://www.instagram.com/sceyonara/" target="_blank">there</a>), doing recreational programming, generating beautiful renderings with Blender, playing bass guitar.</p>
</main>
</div>

---
layout: full
---

<div class="page">
<header><div class="title">Publications</div><p class="note">Point cloud processing and 3D reconstruction, then image processing and machine learning of medical images.</p></header>
<main>
<ul class="pubs"><li><span class="when">2025</span><div><b>Objective Assessment of Target Vitiligo Areas by Semiautomatic Analysis of Standardized UV Images</b><span>JAMA Dermatology</span></div></li><li><span class="when">2024</span><div><b>Automatic Acne Severity Grading with a Small and Imbalanced Data Set of Low-Resolution Images</b><span>Dermatology and Therapy</span></div></li><li><span class="when">2022</span><div><b>Graph-based Computation of Voronoi Diagrams on Large-scale Point-based Surfaces</b><span>Eurographics (short paper)</span></div></li><li><span class="when">2020</span><div><b>A local graph-based structure for processing gigantic aggregated 3D point clouds</b><span>IEEE TVCG</span></div></li><li><span class="when">2018</span><div><b>Out-of-core Resampling of Gigantic Point Clouds</b><span>SGP (poster)</span></div></li><li><span class="when">2016</span><div><b>Point cloud compression using depth maps</b><span>Electronic Imaging</span></div></li></ul>
<p class="more"><a href="https://scholar.google.com/citations?user=fEbApYQAAAAJ" target="_blank">Exhaustive list on Google Scholar</a></p>
</main>
</div>

---
layout: full
---

<div class="page">
<header><div class="title">Interactive demos</div></header>
<main>
<div class="demos">
<Project id="voronoi" tag="Geometry" title="Partial Voronoi Diagrams">Voronoi partitioning on partially known domains, with Lloyd's relaxation.</Project>
<Project id="bilateral" tag="Image processing" title="The Bilateral Filter">Edge-preserving smoothing: spatial closeness meets colour similarity.</Project>
<Project id="normals" tag="Point clouds" title="Normal Estimation">Neighborhood graphs, PCA ellipses and MST orientation propagation.</Project>
</div>
</main>
</div>

---
layout: full
---

<div class="page">
<header><div class="title">Open source</div><p class="note">Tools I build on my own time, in the open.</p></header>
<main>
<ul class="tools"><li><a href="https://arnaudbletterer.github.io/nimbledeck/" target="_blank"><img src="/media/oss/nimbledeck.jpg" alt="A nimbledeck slide with a live 3D shape"><b>nimbledeck</b></a><span>Markdown slide decks that run things: live animation, 3D, Python and video, built on Slidev.</span></li><li><a href="https://arnaudbletterer.github.io/lazygitlab/" target="_blank"><img src="/media/oss/lazygitlab.jpg" alt="The lazygitlab dashboard: to-do list and merge request details"><b>lazygitlab</b></a><span>A keyboard-driven terminal interface for GitLab: review merge requests, watch pipelines and manage issues.</span></li><li><a href="https://arnaudbletterer.github.io/universcan/" target="_blank"><img src="/media/oss/universcan.jpg" alt="The UniverScan main screen"><b>UniverScan</b></a><span>A simple document scanner app for network scanners, running entirely on your own computer.</span></li></ul>
<p class="more"><a href="https://github.com/arnaudbletterer" target="_blank">All my repositories on GitHub</a></p>
</main>
</div>

---
layout: full
---

<div class="page">
<header><div class="title">Writing</div><p class="note">Essays on industrial R&amp;D.</p></header>
<main>
<ul class="essays"><li><a href="https://arnaudbletterer.github.io/2026/12/30/specify-the-need-not-the-solution.html" target="_blank"><img src="/media/covers/specify-the-need-not-the-solution.svg" alt=""><span class="when">30 December 2026</span><b>Specify the Need, Not the Solution</b></a></li><li><a href="https://arnaudbletterer.github.io/2026/09/29/shrink-the-loop-keep-the-gate.html" target="_blank"><img src="/media/covers/shrink-the-loop-keep-the-gate.svg" alt=""><span class="when">29 September 2026</span><b>Shrink the Loop, Keep the Gate</b></a></li><li><a href="https://arnaudbletterer.github.io/2026/09/26/failing-fast-failing-small.html" target="_blank"><img src="/media/covers/failing-fast-failing-small.svg" alt=""><span class="when">26 September 2026</span><b>Failing Fast, Failing Small: The Courage to Narrow Your Scope</b></a></li><li><a href="https://arnaudbletterer.github.io/2026/09/21/the-hubris-of-expertise.html" target="_blank"><img src="/media/covers/the-hubris-of-expertise.svg" alt=""><span class="when">21 September 2026</span><b>The Hubris of Expertise: Why We Must Check the Hypothesis First</b></a></li><li><a href="https://arnaudbletterer.github.io/2026/09/18/the-architecture-of-autonomy-supervisors-workers-and-contracts.html" target="_blank"><img src="/media/covers/the-architecture-of-autonomy-supervisors-workers-and-contracts.svg" alt=""><span class="when">18 September 2026</span><b>The Architecture of Calibrated Autonomy: Contracts, Supervisors, and Deterministic Oracles</b></a></li><li><a href="https://arnaudbletterer.github.io/2026/09/13/the-mentorship-paradox-raising-senior-engineers-in-the-agent-era.html" target="_blank"><img src="/media/covers/the-mentorship-paradox-raising-senior-engineers-in-the-agent-era.svg" alt=""><span class="when">13 September 2026</span><b>The Mentorship Paradox: Raising Senior Engineers in the Age of Autonomous Agents</b></a></li></ul>
<p class="more all-essays"><a href="https://arnaudbletterer.github.io/articles.html" target="_blank">All 15 essays on the website →</a></p>
</main>
</div>

---
layout: full
class: ab-stage
---

<div class="opening end">
<Avatar :size="130" />
<div class="name">Thank you.</div>
<Contact />
<p class="made">Slides made with <a href="https://arnaudbletterer.github.io/nimbledeck/" target="_blank">Nimbledeck</a></p>
</div>
