-- ============================================================================
-- MIST Nuclear Engineering Club (MNEC) — Verified Initial Seed Data
-- ============================================================================

-- 1. ABOUT & DEPARTMENT CONNECTION SECTIONS
INSERT INTO public.about_sections (section_key, title, subtitle, body, bullet_items, metadata, display_order)
VALUES
  (
    'club_overview',
    'About MIST Nuclear Engineering Club (MNEC)',
    'Nuclear for Peace — Official Student Society of the Department of NSE, MIST',
    'The MIST Nuclear Engineering Club (MNEC) is the official student-led academic and professional society operating under the supervision of the Department of Nuclear Science and Engineering (NSE) at the Military Institute of Science and Technology (MIST), Mirpur Cantonment, Dhaka, Bangladesh. Established to foster curiosity, technical excellence, and collaboration, MNEC connects aspiring nuclear engineers with industry leaders, researchers, and global nuclear youth networks. Our mission is to demystify nuclear technology, promote peaceful applications of nuclear science—from clean energy and reactor physics to medical physics and radiation protection—and prepare students for impactful careers in Bangladesh''s growing nuclear sector.',
    '[
      "Advancing Nuclear Science, Engineering, and Innovation at MIST.",
      "Bridging Classroom Theory with Next-Generation Nuclear Technology.",
      "Build practical skills beyond the core NSE curriculum through simulation and software training.",
      "Network with alumni, faculty, and professionals in Bangladesh''s energy and research sectors.",
      "Collaborate on team research projects, technical publications, and national competitions."
    ]'::jsonb,
    '{
      "motto": "Nuclear for Peace",
      "host_institution": "Military Institute of Science and Technology (MIST), Mirpur Cantonment, Dhaka, Bangladesh",
      "parent_department": "Department of Nuclear Science and Engineering (NSE)",
      "early_initiatives_year": "2022",
      "formal_journey_year": "2023"
    }'::jsonb,
    1
  ),
  (
    'core_purposes',
    'Core Purposes & Activity Pillars',
    'Peaceful Applications, Technical Mastery & Scientific Outreach',
    'MNEC encourages students to explore nuclear energy and nuclear science & engineering while spreading verified knowledge of peaceful nuclear applications—including power generation, medical diagnostics and therapy, industrial and agricultural uses, radiation protection, and nuclear security and safeguards—through online and offline initiatives extending beyond institutional boundaries.',
    '[
      {
        "pillar": "Technical Workshops & Software Training",
        "detail": "Hands-on sessions covering computational and simulation tools used in nuclear engineering, reactor analysis, CAD modeling, and scientific computing."
      },
      {
        "pillar": "Seminars & Industry Talks",
        "detail": "Guest lectures featuring nuclear scientists, engineers, and faculty discussing power plant operations (such as the Rooppur Nuclear Power Plant project), nuclear safety, and emerging research trends."
      },
      {
        "pillar": "Competitions & Innovation Showcases",
        "detail": "Intra-university and national engineering challenges, poster presentations, technical quizzes, and project exhibitions encouraging creative problem-solving in energy and radiation applications."
      },
      {
        "pillar": "Industrial Visits & Field Tours",
        "detail": "Organized study tours to research reactors, atomic energy establishments, and national scientific facilities to give students direct exposure to operational nuclear infrastructure."
      },
      {
        "pillar": "Research & Global Collaboration",
        "detail": "Supporting student participation in national and international forums, including youth initiatives alongside organizations like the Bangladesh Youth Nuclear Congress (BYNC)."
      }
    ]'::jsonb,
    '{}'::jsonb,
    2
  ),
  (
    'department_nse',
    'Department of Nuclear Science & Engineering (NSE), MIST',
    'Academic Foundation Raised in 2014',
    'The Department of Nuclear Science and Engineering (NSE) at MIST was raised in 2014, commencing its first academic session on 5 February 2015 with 40 undergraduate students in the maiden batch, followed by postgraduate programs starting in the October 2015 session. The department connects students with a national ecosystem anchored by the Rooppur Nuclear Power Plant, Bangladesh Atomic Energy Commission (BAEC), Atomic Energy Research Establishment (AERE), and nuclear medicine and industrial facilities.',
    '[
      "B.Sc. in Nuclear Engineering (NE)",
      "M.Sc. and M.Engg. in Nuclear Science and Engineering (NSE)",
      "Ph.D. in Nuclear Science and Engineering (NSE)",
      "1–4 Week Specialized Short Courses"
    ]'::jsonb,
    '{
      "vision": "To create skilled and competent professionals in the field of Nuclear Engineering with high morals to meet national and global needs through creative research and innovations.",
      "mission_1": "Provide advanced Nuclear Engineering knowledge and learning through quality education and research.",
      "mission_2": "Discover, demonstrate, and secure innovative nuclear technology-aided solutions and critical infrastructure.",
      "maiden_session": "5 February 2015 (40 undergraduate students)",
      "postgraduate_launch": "October 2015"
    }'::jsonb,
    3
  ),
  (
    'official_contacts',
    'Official Contacts & Institutional Directory',
    'Connect with MNEC & MIST NSE',
    'Reach out to the MIST Nuclear Engineering Club for academic collaborations, competition inquiries, membership verification support, or departmental coordination.',
    '[]'::jsonb,
    '{
      "email": "mnec@mist.ac.bd",
      "address": "Department of Nuclear Science & Engineering (NSE), Military Institute of Science and Technology (MIST), Mirpur Cantonment, Dhaka, Bangladesh",
      "facebook_url": "https://www.facebook.com/mistnuclearclub/",
      "department_url": "https://mist.ac.bd/department/nuclear_science_and_engineering/home/11",
      "club_directory_url": "https://mist.ac.bd/page/nuclear-engineering-club"
    }'::jsonb,
    4
  )
ON CONFLICT (section_key) DO UPDATE SET
  title = EXCLUDED.title,
  subtitle = EXCLUDED.subtitle,
  body = EXCLUDED.body,
  bullet_items = EXCLUDED.bullet_items,
  metadata = EXCLUDED.metadata,
  display_order = EXCLUDED.display_order;

-- 2. VERIFIED DOCUMENTED ACTIVITIES
INSERT INTO public.activities (
  title,
  slug,
  category,
  event_date,
  year_label,
  location,
  summary,
  description,
  highlights,
  is_featured
)
VALUES
  (
    'A Case Study Competition on Nuclear & Radiological Accidents',
    'case-study-competition-nuclear-radiological-accidents-2022',
    'Competition',
    '2022-09-15',
    '2022',
    'MIST Campus, Mirpur Cantonment, Dhaka',
    'An analytical case-solving competition examining historical nuclear and radiological incidents to extract safety, engineering, and human-factors lessons.',
    'Organized by MNEC in 2022, this flagship engineering case study competition challenged students to investigate root causes, criticality physics, radiological protection failures, and regulatory lessons from landmark nuclear events. Among the notable winning entries was "The Demon Core: Lessons Learned from Consecutive Nuclear Accidents", highlighting rigorous technical analysis and nuclear safety culture.',
    ARRAY[
      'Winning study: "The Demon Core: Lessons Learned from Consecutive Nuclear Accidents"',
      'Focus on reactor safety culture, criticality control, and radiation protection',
      'Student-led technical evaluation and presentation showcase'
    ],
    true
  ),
  (
    'Nuclear Marathon — Campus Radiation & Technical Challenge',
    'nuclear-marathon-campus-challenge',
    'Campus Event',
    '2023-03-10',
    '2022–2023',
    'MIST Campus, Mirpur Cantonment, Dhaka',
    'An interactive campus-wide event blending hands-on radiation source finding, technical nuclear quizzes, and structured treasure-hunt problem solving.',
    'Held during the 2022–2023 term, the Nuclear Marathon brought practical nuclear instrumentation and rapid engineering problem-solving out of the classroom. Participating student teams competed across multi-stage checkpoints featuring simulated radiation source detection tasks, nuclear science and engineering quizzes, and analytical treasure-hunt challenges.',
    ARRAY[
      'Hands-on radiation source finding exercise',
      'Multi-round nuclear science and engineering quiz',
      'Team-based campus technical treasure hunt'
    ],
    true
  ),
  (
    'MNEC Technical Quiz Competitions & Webinars Series',
    'mnec-technical-quizzes-and-webinars',
    'Webinar',
    '2023-01-20',
    '2022–2023',
    'MIST Campus & Online',
    'Academic quiz competitions and expert webinars exploring nuclear power, medical physics, research pathways, and career opportunities.',
    'MNEC regularly hosts intra-university and inter-institutional nuclear quiz competitions alongside online webinars featuring researchers and professionals. These sessions introduce students to peaceful nuclear applications in power generation, medical diagnostics and therapy, agriculture, and global nuclear research ecosystems.',
    ARRAY[
      'Interactive nuclear technology and reactor physics quizzes',
      'Expert webinars on research and career pathways in nuclear engineering',
      'Open participation extending beyond institutional boundaries'
    ],
    true
  ),
  (
    'MNEC Club Magazine & Peaceful Nuclear Publications',
    'mnec-club-magazine-and-publications',
    'Publication',
    '2023-05-01',
    '2022–2023',
    'Department of NSE, MIST',
    'Student-authored club magazines and educational publications demystifying peaceful applications of nuclear science and engineering.',
    'From its founding initiatives onward, MNEC has published club magazines and educational digests covering nuclear energy, radiation safety, nuclear medicine, and national developments such as the Rooppur Nuclear Power Plant, fostering scientific writing and peer knowledge sharing among NSE students.',
    ARRAY[
      'Inaugural MNEC club magazine and recurring technical features',
      'Articles on clean power, radiation protection, and safeguards',
      'Platform for undergraduate and postgraduate student authors'
    ],
    false
  )
ON CONFLICT (slug) DO NOTHING;

-- 3. VERIFIED NEWS & MILESTONE ANNOUNCEMENTS
INSERT INTO public.news (
  title,
  slug,
  category,
  summary,
  content,
  is_featured,
  published_at
)
VALUES
  (
    'MNEC Digital Member Hub & Verified Membership Portal Launch',
    'mnec-digital-member-hub-launch',
    'Announcement',
    'Registered MNEC members can now activate their online portal accounts using their official offline-issued MNEC Membership Number.',
    'The MIST Nuclear Engineering Club (MNEC) has launched its unified digital academic platform under the motto "Nuclear for Peace." Members who have completed offline club registration and received an official MNEC Membership Number can now create their verified online accounts to publish technical articles, participate in peer Q&A discussions, and access gated NSE course and simulation resources. Executive committee updates, alumni profiles, and upcoming event notices will be published directly through this portal.',
    true,
    '2026-01-15T09:00:00Z'
  ),
  (
    'Academic Heritage: Department of Nuclear Science & Engineering at MIST',
    'department-of-nse-mist-academic-heritage',
    'Department Update',
    'Operating under the supervision of MIST''s NSE Department (raised in 2014; first academic session 5 February 2015), MNEC bridges classroom theory with national nuclear milestones.',
    'Raised in 2014 and welcoming its maiden undergraduate batch of 40 students on 5 February 2015—followed by M.Sc., M.Engg., and Ph.D. programs in October 2015—the Department of Nuclear Science and Engineering (NSE) at MIST prepares skilled engineers for Bangladesh''s nuclear sector. Operating under departmental supervision, MNEC complements B.Sc., postgraduate, and 1–4 week short-course curricula through workshops, seminars, industrial visits, and collaboration with organizations such as BAEC, AERE, and the Bangladesh Youth Nuclear Congress (BYNC).',
    true,
    '2025-11-10T09:00:00Z'
  ),
  (
    'Expanding Student Engagement Across Nuclear Safety, Simulation & Youth Networks',
    'expanding-student-engagement-nuclear-safety-simulation',
    'Event Notice',
    'From the Nuclear Marathon and Radiological Accident Case Study Competitions to software workshops, MNEC continues building hands-on engineering competency.',
    'Building on documented milestones since 2022—including the Case Study Competition on Nuclear & Radiological Accidents and the campus-wide Nuclear Marathon—MNEC continues to organize computational simulation workshops, Rooppur Nuclear Power Plant industry talks, and research showcases. Follow our official announcements and Facebook page (facebook.com/mistnuclearclub) for upcoming workshop schedules and competition calls.',
    false,
    '2025-09-20T09:00:00Z'
  )
ON CONFLICT (slug) DO NOTHING;

-- 4. VERIFIED PANEL / LEADERSHIP RECORD (Past Leadership from Brief)
-- Note: Current Executive Committee & Faculty Advisor records are left unseeded
-- so Club Admins can populate the active panel directly via /admin while the UI
-- displays clean empty states for unfilled current positions.
INSERT INTO public.panel_members (
  full_name,
  designation,
  panel_group,
  tenure,
  department_info,
  bio,
  display_order,
  is_current
)
SELECT
  'Md Nazmul Hassan',
  'President',
  'Past Leadership',
  'Oct 2022 – May 2023',
  'Department of Nuclear Science & Engineering, MIST',
  'Served as President of the MIST Nuclear Engineering Club (Oct 2022 – May 2023), leading campus initiatives including the Nuclear Marathon and student membership growth.',
  10,
  false
WHERE NOT EXISTS (
  SELECT 1 FROM public.panel_members
  WHERE full_name = 'Md Nazmul Hassan' AND tenure = 'Oct 2022 – May 2023'
);
