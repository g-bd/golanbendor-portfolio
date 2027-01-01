export type Language = 'en' | 'he';
export type Direction = 'ltr' | 'rtl';

export const translations = {
    en: {
        nav: {
            brand_name: "Golan Ben-Dor",
            about: "About",
            skills: "Skills",
            work: "Work",
            knowledge: "Knowledge Hub",
            publications: "Publications",
            contact: "Contact",
        },
        hero: {
            name: "DR. GOLAN BEN-DOR",
            title: "URBAN MOBILITY SCIENTIST",
            headline_prefix: "SIMULATING",
            headline_suffix: "THE FUTURE",
            description: "I work with transport agencies to evaluate major projects under uncertainty, using real-world data, agent-based models, AI and scenario analysis. I also lecture to companies on leveraging AI tools to transform complex challenges into streamlined workflows.",
            description_collaboration: "Current collaborations include the Ministry of Transport, Netivei Ayalon, Netivei Israel, the Jerusalem Master Transportation Team, and the Central Bureau of Statistics (CBS).",
            cta: "Explore Models"
        },
        trusted_by: "TRUSTED BY AND COLLABORATING WITH INDUSTRY LEADERS",
        trusted_companies: {
            mot: "Ministry of Transport",
            netivei_israel: "Netivei Israel",
            netivei_ayalon: "Netivei Ayalon",
            jerusalem_team: "Jerusalem Transportation Team",
            cbs: "CBS"
        },
        recognition: {
            label: "// RECOGNITION & AWARDS",
            subtitle: "13+ academic and professional honors",
            awards: [
                {
                    year: "2022",
                    title: "Global Young Scientists Summit (GYSS)",
                    desc: "Selected from 1,700 applicants worldwide"
                },
                {
                    year: "2019",
                    title: "Pritzker Forum on Global Cities, Chicago",
                    desc: "Represented Tel Aviv University in a global student delegation"
                },
                {
                    year: "2023",
                    title: "Mordechai Ofer Foundation",
                    desc: "PhD excellence scholarship — transportation, land and environmental research"
                },
                {
                    year: "2019-2023",
                    title: "\"Shlomo Shmeltzer\" Smart Transportation Institute",
                    desc: "Innovation scholarship for intelligent transportation research, Tel Aviv University"
                },
                {
                    year: "2020-2023",
                    title: "Israeli Smart Transportation Research Center (ISTRC)",
                    desc: "PhD excellence scholarship, Technion"
                },
                {
                    year: "2021",
                    title: "Bavarian-Israeli Smart City Workshop, Munich",
                    desc: "Selected participant — Bavarian State Ministry of Economic Affairs"
                }
            ]
        },
        globe: {
            label: "// GLOBAL REACH",
            title: "Presented in 16 cities worldwide",
            cities: "Chicago · Singapore · Munich · London · Stockholm · Warsaw · Lyon · Porto · Leuven · Vilnius · Limassol · Manchester · Orlando · Berlin · Tel Aviv",
            aria: "Interactive globe showing cities where Dr. Golan Ben-Dor has presented his research"
        },
        about: {
            title: "About Me",
            role_title: "The Architect of Flow",
            role_desc: "With a PhD from Tel Aviv University, I bridge the gap between theoretical algorithms and concrete urban reality. My work focuses on Robust Policy Evaluation—ensuring that billion-dollar decisions handle uncertainty. I also lecture to companies on AI-native workflows, showing teams how to leverage cutting-edge AI tools to transform complex challenges into elegant solutions.",
            current_label: "Current",
            current_role: "Authorized Consultant",
            current_org: "Netivei Ayalon & Ministry of Transport (via Eshed)",
            current_label2: "Current",
            current_role2: "AI Workflow Consultant & Lecturer",
            current_org2: "Corporate Training & Consulting",
            past_label: "2016 - 2023",
            past_role: "Transport Simulation Scientist",
            past_org: "Geosimulation Lab, TAU",
            past_label2: "2023",
            past_role2: "Academic Lecturer (GIS)",
            past_org2: "Tel Aviv University",
            skills_title: "Technical Arsenal",
            skills_desc: "Core technologies used for simulation & analysis:",
            phd_title: "PhD Research",
            phd_desc: "\"Combating Congestion: Robust Transportation Policy Evaluation\"",
            msc_title: "Master's Thesis",
            msc_desc: "\"Evaluating the Impacts of Dedicated Bus Lanes on Urban Traffic with an Agent-Based Model\""
        },
        work: {
            title: "Selected Work",
            status_live: "LIVE",
            status_completed: "COMPLETED",
            status_validation: "VALIDATION",
            status_ongoing: "ONGOING",
            google_title: "Google Maps Analytics",
            google_desc: "Strategic planning for the Ministry of Transport. Harnessing massive API datasets to visualize real-time congestion and optimize traffic count distribution.",
            google_role: "Role: Method Lead, Technical Advisor, Co-PI",
            google_link: "View Analysis →",
            jerusalem_title: "Jerusalem Master Plan",
            jerusalem_desc: "Evaluated \"Carrot and Stick\" strategies for Jerusalem. Findings showed how congestion pricing stabilizes the impact of Shared Automated Cars on public transport usage.",
            jerusalem_link: "View Simulation →",
            blind_title: "Blind Control Reconstruction",
            blind_desc: "Rigorous \"blind\" reconstruction of the Beer Sheva traffic model results to validate the integrity and accuracy of the simulation for government approval.",
            blind_link: "View Methodology →",
            status_simulation: "SIMULATION",
            status_research: "ISTRC 2026",
            counts_title: "Traffic Count Sampling Design",
            counts_desc: "Where should a city count its traffic? A network-science methodology developed at the Ministry of Transport that selects the exact links to count for validating Israel's metropolitan transport models.",
            counts_link: "View Research →",
            brt_title: "BRT Corridor Analysis",
            brt_desc: "Agent-based simulation of the Pink Line BRT corridor, powered by Replan and in partnership with Netivei Ayalon. Corridor-level demand and modal shift analysis — run in-house, before any infrastructure decision is made.",
            brt_link: "View Case Study →",
            status_survey: "NATIONAL · 2026",
            cordon_title: "National Cordon & Screenline Survey",
            cordon_desc: "The first full-national traffic count survey for validating Israel's five strategic transport models. I orchestrated the methodology and coordinated 355 count stations across Netivei Israel, Netivei Ayalon and JTMT.",
            cordon_link: "Explore the Map →",
            ai_title: "AI-Enhanced Workflows",
            ai_desc: "Pioneering AI-Native Development using Claude, Gemini, and Codex to accelerate simulation pipelines and automate complex spatial SQL queries.",
            ai_link: "Learn More →",
            all_work_title: "All Case Studies",
            all_work_desc: "Browse the full index of projects and case studies — methodology, agencies, status and tags for each.",
            all_work_link: "View All →"
        },
        knowledge: {
            title: "Knowledge Hub",
            tv_tag: "TV INTERVIEW",
            tv_title: "Public Transportation in the Future",
            tv_desc: "Interview on Channel 13 News discussing the future of public transportation and urban mobility.",
            tv_link: "https://13tv.co.il/item/news/domestic/internal/public-transportation-1255544/",
            podcast_tag: "VIDEO PODCAST",
            podcast_title: "AI-Native Workflows",
            podcast_ep: "Leveraging AI Tools for Complex Problem Solving",
            podcast_link: "Watch Episode",
            news: [
                {
                    tag: "PRESS",
                    title: "\"Study: Jerusalem congestion charge cut traffic by a quarter.\"",
                    source: "Calcalist Feature",
                    image: "/article news.jpg",
                    link: "https://www.calcalist.co.il/local_news/article/ry11iv5cz0",
                    isLong: true,
                    scrollDepth: '-20%',
                    duration: 15000,
                    disableMobileScroll: true,
                    mobileTitle: "Study: Congestion charge cuts traffic by 25%.",
                    mobileImageClassName: "h-full object-cover object-right-top md:h-auto md:object-center",
                },
                {
                    tag: "PRESS",
                    title: "Like a bus, but empty and motionless: The study exposing the inefficiency of smart transportation",
                    source: "TheMarker Feature",
                    image: "/article news 2.jpg",
                    link: "https://www.themarker.com/dynamo/cars/2020-02-19/ty-article/.premium/0000017f-e0f6-d38f-a57f-e6f6deb60000",
                    isLong: true,
                    scrollDepth: '-55%',
                    duration: 10000,
                    scrollDuration: 8000, // Scroll in 8s, pause 2s before next slide
                    disableMobileScroll: true,
                    overlayGradient: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)', // Lighter gradient
                    mobileTitle: "Smart Transport Inefficiency?",
                },
                {
                    tag: "PRESS",
                    title: "Right Around the Corner: The Bus Will Arrive Exactly When You Need It",
                    source: "Mako Feature",
                    image: "/article news 3.jpg",
                    link: "https://www.mako.co.il/nexter-internet/developments/Article-e34ae227f71af51006.htm",
                    isLong: true,
                    scrollDepth: '-80%',
                    duration: 60000,
                    mobileTitle: "The Bus Arrives On Time.",
                }
            ],
            publications_tag: "PUBLICATIONS",
            view_all_publications: "View All Publications →",
            papers: {
                robust_title: "Robust Policy Evaluation",
                robust_desc: "Agent-based evaluation of congestion charges and parking prices in central Jerusalem. MATsim scenarios show how fees reduce congestion and emissions and encourage travelers to switch from private cars.",
                robust_meta: "Transportation Research Part A • 2024",
                scale_title: "Agent-Based Modeling at Scale",
                scale_desc: "Parallel framework for large-scale urban traffic simulation in MATsim. Automatically clusters traffic to partition the network, balance cores, and reduce synchronization, delivering faster simulations on real road networks.",
                scale_meta: "Simulation Modelling Practice and Theory • 2023",
                downscaling_title: "Population Downscaling in MATsim",
                downscaling_desc: "Studies MATsim downscaling by comparing full and sampled populations in Sioux Falls. Shows which reduced agent shares preserve key traffic statistics and where further scaling distorts network dynamics.",
                downscaling_meta: "Simulation Modelling Practice and Theory • 2021"
            }
        },
        contact: {
            title: "LET'S CONNECT",
            desc: "Open to consulting on national and metropolitan models, data infrastructure for mobility analytics, and research collaborations.",
            phone: "+972-52-293-7463",
            phone_label: "SECURE LINE //",
            resume: "Resume",
            footer: "© 2026 Golan Ben-Dor."
        },
        footer_links: {
            accessibility: "Accessibility Statement",
            privacy: "Privacy Policy",
        },
        accessibility: {
            back_home: "Back to Portfolio",
            last_updated: "Last updated: December 2026",
            title: "Accessibility Statement",
            subtitle: "Our commitment to inclusive digital access",
            commitment_label: "OUR COMMITMENT",
            commitment_title: "Equal Access For All",
            commitment_text: "Dr. Golan Ben-Dor is committed to making this website accessible to all users, including persons with disabilities, in accordance with the Equal Rights for Persons with Disabilities Law (5758-1998) and the Israeli Standard IS 5568 (WCAG 2.0 Level AA).",
            done_label: "ACCESSIBILITY FEATURES",
            done_title: "What We've Done",
            done_items: [
                "All images include descriptive alternative text",
                "Navigation and interactive controls include ARIA labels",
                "Color contrast meets WCAG 2.0 AA standards throughout",
                "Keyboard navigation is fully supported",
                "Full Hebrew (RTL) and English (LTR) language support",
                "Decorative background animations are disabled when the user enables the \"reduce motion\" system setting",
                "Compatible with major screen readers (NVDA, VoiceOver)",
            ],
            exceptions_label: "KNOWN LIMITATIONS",
            exceptions_title: "Partial Compliance — Noted Exceptions",
            exceptions_text: "The following elements have partial accessibility limitations. They are noted here for full transparency:",
            exceptions_items: [
                "Decorative background videos (conference footage, simulation clips) do not include captions",
                "The three-dimensional city on the home page is visual only. Its time of day can be set with a keyboard slider that announces the time and the total, but the count on an individual road appears only with a mouse. The Jerusalem case study offers a road selector and an hourly table",
                "The other three-dimensional scenes (project previews, the AI steps, the document library and the closing road) are visual only. What each one shows is written beside it, the AI steps can be chosen with buttons, and pausing motion stops them all",
                "Interview, podcast and lecture videos (played on request) have no caption track; their original audio is in Hebrew and each is summarized in text beside the player",
                "Some animated text transitions (hero section) do not have screen-reader equivalents — the static text is always present in the DOM",
                "The ISTRC 2026 conference poster is presented as an image; its full text content is not separately available as an accessible text transcript",
            ],
            coordinator_label: "ACCESSIBILITY COORDINATOR",
            coordinator_title: "Contact for Accessibility",
            coordinator_text: "To report an accessibility issue, request content in an accessible format, or ask for assistance navigating this site, please contact:",
            coordinator_name: "Dr. Golan Ben-Dor",
            coordinator_phone: "+972-52-293-7463",
            coordinator_email: "golanbendor@gmail.com",
            coordinator_response: "We aim to respond to all accessibility requests within 5 business days.",
        },
        privacy: {
            back_home: "Back to Portfolio",
            last_updated: "Last updated: September 2026",
            title: "Privacy Policy",
            subtitle: "Simple and honest",
            overview_label: "OVERVIEW",
            overview_title: "We Collect Nothing",
            overview_text: "This website (drbendor.com) does not collect, store, or process any personal data from visitors. There are no contact forms, no account registration, no newsletter, and no tracking cookies placed by this site.",
            data_label: "DATA COLLECTION",
            data_title: "Personal Data",
            data_text: "None. This is a static portfolio website. Visiting this site does not result in any personal data being collected or stored by us.",
            cookies_label: "COOKIES",
            cookies_title: "Cookie Policy",
            cookies_text: "This site sets no cookies of its own — no tracking, analytics, or marketing cookies. Your light/dark display preference is saved in your browser's local storage only and is never sent anywhere. Note that YouTube videos, which load only when you choose to play them, may set cookies of their own (see Third-Party Services below).",
            hosting_label: "HOSTING",
            hosting_title: "Infrastructure Logs",
            hosting_text: "This site is hosted on Vercel. As part of standard infrastructure operation, Vercel may collect server access logs (IP address, browser type, requested URL) for infrastructure and security purposes. This data is collected by Vercel, not by us, and is governed by Vercel's Privacy Policy.",
            hosting_link_text: "Vercel Privacy Policy →",
            hosting_link_url: "https://vercel.com/legal/privacy-policy",
            links_label: "EXTERNAL LINKS",
            links_title: "Third-Party Services",
            links_text: "This site links to external services including WhatsApp, LinkedIn, GitHub, Google Scholar, and academic publishers. This site also embeds YouTube videos; when these play, YouTube may set cookies on your browser, governed by Google's privacy policy. These services have their own privacy policies. We are not responsible for their data practices.",
            contact_label: "QUESTIONS",
            contact_title: "Contact",
            contact_text: "For any privacy-related questions:",
            contact_email: "golanbendor@gmail.com",
            contact_phone: "+972-52-293-7463",
        },
        carousel: [
            {
                tag: "STRATEGIC MEETING",
                title: "Google-Ministry Partnership",
                desc: 'Presenting National Traffic Monitoring Platform',
                image: "/key note 5.jpg"
            },
            {
                tag: "KEYNOTE",
                title: "Smart Cities Summit 2024",
                desc: 'Keynote Speaker: "Data-Driven Urbanism"',
                image: "/key note 1.jpg",
                bgPosition: '25% top'
            },
            {
                tag: "COURSE VIDEO",
                title: "Advanced MATSim Modeling Course",
                desc: 'Teaching session: Transport Simulation Fundamentals',
                videoFile: "/Golan%20Course%201.mp4"
            },
            {
                tag: "VIDEO",
                title: "ISTRC 2021 Conference",
                desc: 'Talk: "Simulating Shared (Autonomous) Demand-Responsive Transport"',
                image: "/key note 4.jpg", // Fallback image if needed, though video will cover it
                youtubeId: "3inUnuxH_W0",
                startTime: 23
            },
            {
                tag: "CONFERENCE",
                title: "MATSim User Meeting",
                desc: 'Presenting Research: "Robust Policy Evaluation in Jerusalem"',
                image: "/key note 4.jpg"
            },
            {
                tag: "PANEL",
                title: "Transport Innovation Hub",
                desc: 'Expert Panel: "The Future of Simulation"',
                image: "/key note 2.jpg",
                bgPosition: '25% top'
            },
            {
                tag: "WORKSHOP",
                title: "Urban Future Conference",
                desc: 'Leading Workshop: "Agents of Change"',
                image: "/key note 3.jpg",
                bgPosition: 'center',
                mobileBgPosition: 'top right'
            },
            {
                tag: "COURSE VIDEO",
                title: "GIS Course at Tel Aviv University",
                desc: 'Academic Lecture: Geographic Information Systems',
                videoFile: "/Golan%20Course%202.mp4",
                videoPosition: "center 85%"
            },
            {
                tag: "PRESENTATION",
                title: "National Transport Strategy",
                desc: 'Presenting Advanced Modeling Frameworks',
                image: "/key note 6.jpg"
            },
            {
                tag: "POSTER",
                title: "ISTRC 2026 Conference",
                desc: 'Centrality-based Sampling for Traffic Count Validation',
                image: "/key note 7.jpeg"
            },
            {
                tag: "TALK",
                title: "ISTRC 2026 Conference",
                desc: 'Google Routes to Road Segments: Travel Time Monitoring',
                image: "/key note 8.jpeg"
            }
        ],
        jerusalem_article: {
            title: "Simulation-based policy evaluation of monetary car driving disincentives in Jerusalem",
            subtitle: "Published in Transportation Research Part A",
            hero_text: "How could congestion charges and parking policy change travel in Jerusalem? We built and validated a MATSim model to test the trade-offs before implementation. One study scenario reduced car arrivals by 25% with an approximately €10 daily charge.",
            study_highlight: "In our study, we established and validated a multimodal agent-based simulation of Jerusalem using MATSim, investigating how congestion charges and parking pricing can significantly impact traffic flow within the city center.",
            study_finding: "In the modeled scenario, a daily charge of approximately €10 reduced car arrivals by 25%. This is a simulation result, not an observed change following implementation. Combined congestion and parking pricing also discouraged trips within the city.",

            // Page UI
            back_to_portfolio: "Back to Portfolio",
            research_team: "Research Team",
            research_team_desc: "Golan Ben-Dor, Dr. Ido Klein, Dr. Aleksey Ogulenko, Prof. Eran Ben-Elia and Prof. Itzhak Benenson, in collaboration with the Jerusalem Transportation Master Plan Team (JTMT).",
            research_quote: "Together with my co-authors Dr. Ido Klein, Dr. Aleksey Ogulenko, Prof. Eran Ben-Elia and Prof. Itzhak Benenson we've embarked on a journey to explore innovative solutions...",
            fresh_insights: "Fresh Insights",
            cta_heading: "Ready to dive deeper?",

            blog_section: {
                title: "Can pricing reduce congestion without weakening public transport?",
                intro: "New mobility services can attract passengers away from buses as well as private cars. The study tested how shared automated vehicles, congestion charges and parking prices interact across Jerusalem's transport network.",

                contribution_title: "Our Contribution",
                contribution_p1: "We represented travelers and their daily journeys in MATSim. Each simulated traveler can adapt their route and transport mode as costs and network conditions change, allowing policies to be compared within the same transport system.",
                contribution_p2: "We compared shared automated vehicle services, congestion charging and parking pricing, both separately and in combination. The model makes it possible to examine the trade-offs before a policy is introduced.",
                contribution_p3: "Our model showed that introducing Shared Automated Cars alone (the \"carrot\") could divert people from Public Transport. Adding a \"stick\" like congestion/parking pricing, however, creates a balanced use of both.",
                contribution_p4: "Interestingly, easing traffic in congestion-charged areas can paradoxically attract more private cars.",

                impact_title: "Why It Matters",
                impact_text: "The policy package matters more than any single measure. Planners can use the model to compare effects on car use and public transport, including unintended responses, before choosing a pricing strategy.",

                video_title: "See It in Action",
                video_desc: "I have created a video simulation to visually represent the model (Via by Simunto).",
            },

            cta_button: "Read Full Article",
            cta_link: "https://linkinghub.elsevier.com/retrieve/pii/S0965856424001095"
        },
        google_article: {
            title: "Building a Digital Basemap of Israel's Road Network",
            subtitle: "Ministry of Transport · National Travel-Time Project",
            hero_text: "How I built a production-ready system that creates accurate digital basemaps of urban road networks — the foundation for measuring real travel times across Israel's major cities.",

            back_to_portfolio: "Back to Portfolio",
            project_team: "The Project",
            project_team_desc: "Developed for the Ministry of Transport's Transport Planning Division, in partnership with the Jerusalem Transportation Master Plan Team (JTMT) and in collaboration with Eng. Marcus Szeinuk and Dr. Ido Klein.",
            project_quote: "Every travel-time measurement is only as good as the map underneath it. This system makes sure that map is right.",
            fresh_insights: "Case Study",

            blog_section: {
                title: "From Raw Road Network to Production-Ready Basemap",
                intro: "To measure how traffic really flows through a city, you first need a precise digital map of every road segment — in each direction of travel. Off-the-shelf maps aren't accurate enough for that. So I built a system that creates these 'basemaps' from scratch, for Tel Aviv, Jerusalem, Haifa and Be'er Sheva.",

                how_title: "How It Works",
                how_p1: "At the start of the process, the city's road network is loaded and broken down into directed segments — a two-way street becomes two separate one-way links, each with its own unique ID.",
                how_p2: "Each segment is then compared against real-world driving routes. The system automatically measures how well the two geometries match, and flags every mismatch.",
                how_p3: "A dedicated visual review interface lets an analyst inspect each flagged segment on an interactive map, fix it with a few clicks — adjust endpoints, add waypoints, re-check — and approve it. Keyboard shortcuts make reviewing hundreds of segments fast.",
                how_p4: "The result: a validated, export-ready basemap that feeds the national travel-time measurement system.",

                ai_title: "Built AI-Native, End to End",
                ai_text: "I built this entire system — the data processing, the interactive review interface, the automated test suite, and the production deployment — using AI-native development workflows with tools like Claude and Codex. AI didn't just write code snippets; it powered the full cycle: architecture, implementation, automated testing, and production hardening. This is exactly the workflow I teach in my AI lectures and consulting.",

                impact_title: "Why It Matters",
                impact_text: "A consistent road network is the foundation for interpreting travel-time measurements. The workflow makes route mismatches visible, supports review and correction, and produces an exportable basemap through a repeatable process.",

                video_title: "The System in Action",
                video_desc: "A walkthrough of the basemap creation and review workflow.",
            },

            stats: {
                cities_value: "4",
                cities_label: "Metropolitan Areas",
                production_value: "LIVE",
                production_label: "In Production",
            },

            cta_heading: "Want AI-native workflows like this in your organization?",
            cta_button: "Get in Touch",
        },
        beersheva_article: {
            title: "Beer Sheva Model Validation System",
            subtitle: "Netivei Ayalon · Transport Model QA",
            hero_text: "How I built an AI-native system to reconstruct, validate, and package a complete transport model output — and ship it as a production tool to the customer.",

            back_to_portfolio: "Back to Portfolio",
            project_team: "The Project",
            project_team_desc: "Developed for Netivei Ayalon as part of the Beer Sheva metropolitan transport model certification process, enabling rigorous quality assurance of model outputs before government submission.",
            project_quote: "You can't approve a model you can't verify. This system makes verification fast, repeatable, and transparent.",
            fresh_insights: "Case Study",

            blog_section: {
                title: "From Raw Model Output to a Validated, Packaged Deliverable",
                intro: "Transport model outputs are complex — dozens of tables, thousands of rows, multiple time periods. Manually checking them against targets takes weeks and is error-prone. I built a system that does it automatically, and ships as a ready-to-use tool.",

                how_title: "How It Works",
                how_p1: "The system reads raw model outputs — road network assignments, transit ridership, route data — and reconstructs each required report table using the exact formulas from the model's specification document.",
                how_p2: "Each reconstructed table is automatically compared against the official target. The system flags every mismatch — missing rows, extra rows, value differences above tolerance — and produces a detailed diff report.",
                how_p3: "A professional Streamlit dashboard lets an analyst review any table, switch between time periods (AM, off-peak, PM), filter by match status, and inspect individual cell-level differences with smart color coding.",
                how_p4: "The entire system was packaged as a standalone deliverable and handed to the customer — including all inputs, scripts, GUI, and documentation — so they can run it independently at any time.",

                ai_title: "Built AI-Native",
                ai_text: "The reconstruction engine, test suite, GUI, and packaging workflow were all built using AI-native development with Claude and Codex. Not just code generation — full-cycle development: architecture design, iterative implementation, automated testing, and production hardening. This is the workflow I teach.",

                impact_title: "Why It Matters",
                impact_text: "Independent reconstruction makes model outputs easier to question and verify. The system exposes missing rows and numerical differences, with calculation methods and source inputs available for review. Flagged differences remain visible until their cause is understood.",

                video_title: "The System in Action",
                video_desc: "A walkthrough of the reconstruction dashboard and validation interface.",
            },

            stats: {
                tables_value: "22",
                tables_label: "Reconstructed Tables",
                periods_value: "3",
                periods_label: "Time Periods Validated",
            },

            cta_heading: "Want AI-native tooling like this for your transport project?",
            cta_button: "Get in Touch",
        },
        transit_article: {
            title: "Public Transport Passenger Surveys",
            subtitle: "Rail stations / On-board bus surveys",
            hero_text: "Passenger surveys show who travels, from where and why. They were scattered across files that no two contractors built the same way. I brought them into one format and built two public viewers on top.",
            stats: {
                stations_value: "32", stations_label: "Rail stations surveyed",
                rail_value: "26,640", rail_label: "Rail questionnaires",
                trips_value: "20,618", trips_label: "Bus trips, Tel Aviv area",
                bus_value: "221,642", bus_label: "Bus questionnaires, Tel Aviv area",
            },
            project_team: "The Work",
            project_team_desc: "Contractors did the fieldwork for the transport authorities, among them Netivei Ayalon. My part starts when the files arrive: the shared data format, the conversion and checks, and the two viewers.",
            blog_section: {
                title: "From Scattered Files to a Map Anyone Can Open",
                intro: "A survey is only useful if the next person can read it. Column names, station codes and file layouts changed from one survey to the next, so every new question began with weeks of cleaning.",
                how_title: "How It Works",
                how_p1: "Every survey is converted into the same set of tables, with the same names for stops, lines, trips and questionnaires.",
                how_p2: "Checks compare the tables with each other and with the source files. What cannot be explained is reported, not silently fixed.",
                how_p3: "For rail, each surveyed station gets its own page: how many boarded, at what hour, and where they came from.",
                how_p4: "For buses, the counts at every stop show how many passengers were on board along each street of the route.",
                map_title: "Two Surveys You Can Turn",
                map_desc: "Both scenes are drawn from the viewers' own data. Drag to turn, or point at a station or a street.",
                impact_title: "Why It Matters",
                impact_text: "Planners, researchers and the public now look at the same numbers, in the same place, without asking for a file first.",
            },
            project_quote: "Data that only its owner can read is not evidence yet.",
            cta_button: "Get in Touch",
        },
        brt_article: {
            title: "BRT Corridor Analysis — Powered by Replan",
            subtitle: "Israel · Netivei Ayalon · BRT",
            hero_text: "Corridor-level demand and modal shift analysis run in-house — before any infrastructure decision is made. Agent-based simulation of the Pink Line BRT corridor, in partnership with Replan and Netivei Ayalon.",

            back_to_portfolio: "Back to Portfolio",
            project_team: "The Partnership",
            project_team_desc: "A joint project with Replan (replan.city) and Netivei Ayalon: bringing corridor-level agent-based simulation in-house, so planners can stress-test BRT scenarios on the Pink Line corridor before committing to infrastructure.",
            project_quote: "A BRT decision reshapes a corridor for decades. Simulating it first — in-house, in days — is the cheapest insurance a planning agency can buy.",
            fresh_insights: "Case Study",

            highlights: {
                h1_title: "Corridor-Level",
                h1_desc: "Not a black-box regional forecast — a focused, high-resolution view of one corridor: demand, boardings, travel times, station by station.",
                h2_title: "Modal Shift",
                h2_desc: "Every simulated traveler chooses between car, bus and BRT. The output is the number that matters: how many drivers actually switch.",
                h3_title: "In-House",
                h3_desc: "The analysis runs inside the organization — scenarios are iterated in days, not procured in months, before any infrastructure decision is made.",
            },

            blog_section: {
                title: "Testing the Pink Line Before It's Built",
                intro: "Bus Rapid Transit promises light-rail performance at a fraction of the cost — but only if the corridor design actually pulls drivers out of their cars. Together with Replan and Netivei Ayalon, we run agent-based simulations of the Pink Line BRT corridor to answer that question before a single lane is repainted.",

                how_title: "How It Works",
                how_p1: "The Pink Line corridor is modeled in Replan's simulation platform — network, stations, dedicated lanes and signal priority — alongside a calibrated baseline of today's traffic.",
                how_p2: "A synthetic population of agents, each with its own daily activity schedule, travels through the corridor. Every agent chooses its mode and route — private car, bus or BRT — reacting to travel times, service frequency and congestion.",
                how_p3: "Scenarios are compared head-to-head against the baseline: corridor-level demand, boarding profiles, travel-time savings, and the modal shift from private cars to the new BRT service.",
                how_p4: "Results arrive in days, not months — run in-house, so the corridor design can be iterated and refined before any infrastructure decision is locked in.",

                partner_title: "Powered by Replan",
                partner_text: "The analysis runs on Replan's cloud simulation platform — purpose-built for testing transit scenarios with agent-based modeling. The partnership brings a capability that used to require months-long consulting studies directly into the planning organization.",
                partner_link_label: "Visit replan.city",

                impact_title: "Why It Matters",
                impact_text: "A BRT corridor is a decades-long commitment of road space, budget and political capital. Getting the demand and modal-shift picture before the design is locked means the infrastructure that gets built is the infrastructure the corridor actually needs.",

                video_title: "Corridor Simulation — Preview",
                video_desc: "Placeholder visualization — the full corridor analysis is available on request.",
            },

            cta_heading: "Want the full Pink Line corridor analysis?",
            cta_button: "Request Case Study",
        },
        counts_article: {
            title: "Where Should a City Count Its Traffic?",
            subtitle: "Ministry of Transport · ISTRC 2026",
            hero_text: "Where should a metropolitan traffic survey count when it cannot count every road? I led the development of a centrality-based method that prioritizes eligible locations within traffic zones, supporting practical surveys for strategic transport-model validation.",

            back_to_portfolio: "Back to Portfolio",
            project_team: "The Research",
            project_team_desc: "Developed at the Ministry of Transport's System-wide Planning Department (\"Eshed\" directorate) together with Eng. Marcus Szeinuk and Dr. Ido Klein, in collaboration with Prof. Shlomo Bekhor of the Technion. Presented as a poster paper at the ISTRC 2026 conference.",
            project_quote: "When we cannot measure every road, the choice of where to count should be explicit, explainable and repeatable.",
            fresh_insights: "Research Spotlight",

            blog_section: {
                title: "From Vague Guidelines to a Transparent Algorithm",
                intro: "Survey budgets, equipment and field conditions limit how many roads can be measured. The task is to choose useful locations across a metropolitan network. Our workflow combines network centrality, eligibility rules and selection within traffic zones to make that choice transparent and repeatable.",

                how_title: "How the Algorithm Works",
                how_p1: "Define suitable count locations: road class, access and minimum segment length restrict which links can be selected. The network used for path calculations and the eligible survey locations serve different purposes.",
                how_p2: "Compute betweenness centrality: calculate shortest paths using travel-time weights and accumulate how often they pass through each link. This describes the structure of the network, not observed traffic volume.",
                how_p3: "Apply trip-distance constraints by road class. These determine which journeys contribute to a link’s centrality, helping the measure reflect metropolitan connections. Travel time and trip distance therefore both shape the result.",
                how_p4: "Select within traffic zones: rank eligible links by centrality and apply the configured sampling target. The current export uses 20% per zone, with rounding and minimum-selection rules; the total can therefore exceed 20%.",
                how_p5: "Review the proposed sample in its geographic and operational context. Zones without eligible links and selected links outside zone boundaries remain explicit, rather than being hidden by a claim of complete coverage.",

                maps_title: "Four Metropolitan Areas, One Algorithm",
                maps_intro: "The methodology was applied to Israel's four metropolitan strategic models. Across the four, 774 count locations were selected out of 3,551 eligible metropolitan links — about 22%, using a 20% per-zone target with rounding and minimum-selection rules. Each map shows the selected links glowing over the model's traffic analysis zones, colored by betweenness centrality score.",
                legend_low: "Lower centrality",
                legend_high: "Highest centrality",
                metro_telaviv: "Tel Aviv",
                metro_jerusalem: "Jerusalem",
                metro_haifa: "Haifa",
                metro_beersheva: "Beer Sheva",
                map_links_label: "links",
                map_eligible_label: "eligible metropolitan links",
                map_selected_label: "selected",
                map_road_label: "Road",
                map_centrality_label: "Centrality",
                map_length_label: "Length",
                map_unnamed: "Unnamed link",
                map_select_prompt: "Hover over a glowing link to see which road it is and how central it sits in the network.",
                map_hint: "Hover or tap a link for details · switch metropolitan area with the buttons",
                map_aria: "Interactive map of selected traffic count locations, colored by betweenness centrality",
                map_zoom_in: "Zoom in",
                map_zoom_out: "Zoom out",
                map_zoom_reset: "Reset zoom",
                map_zoom_hint: "Scroll or pinch to zoom · drag to pan · tap a link",

                science_title: "The Science, Simply",
                science_p1: "Betweenness centrality asks how often a road link lies on shortest paths through the network. Here, shortest means lowest modeled travel time. The distance-constrained calculation credits paths according to their trip distance and the link’s road class. The map’s color scale is a display choice; it does not change the underlying selection.",
                science_p2: "Within each traffic zone, eligible links are ranked by centrality. A configurable target determines how many are selected. This balances network importance with geographic distribution, while leaving field feasibility and available survey resources part of the planning process.",
                science_formula: "for each zone:  select top 20% of class 4–5 links, ranked by Cᵦ(e)",
                science_formula_explainer: "Cᵦ(e) is the link’s centrality from travel-time-weighted paths with road-class trip-distance constraints. Selection uses eligible links within each zone, with rounding and minimum-selection rules. Centrality is not a forecast of traffic volume.",
                demo_caption: "Watch it live: every moment, the shortest route between two random zones lights up. One link keeps getting crossed — the bridge between the two halves of the network. That's high betweenness centrality.",
                demo_share_suffix: "of all shortest routes cross this link",
                demo_hint: "Hover any link to see its share",
                demo_route_word: "route",

                poster_title: "Presented at ISTRC 2026",
                poster_desc: "The methodology was presented as a poster paper at the Israel Section of Transportation Research Conference 2026. The poster describes the general sampling framework; the version deployed for the four metropolitan areas extends it with centrality based on travel time and distance, and per-zone selection, tuned for metropolitan roads.",
                poster_authors: "Dr. Golan Ben Dor, Eng. Marcus Szeinuk, Dr. Ido Klein — Ministry of Transport · Prof. Shlomo Bekhor — Technion",
                poster_button: "View Full-Size Poster",

                impact_title: "Why It Matters",
                impact_text: "The deliverable is a traceable survey proposal: why locations were selected, how the sample is distributed and which constraints were applied. Agencies can review it against field conditions and available resources before collecting counts for model validation.",
            },

            stats: {
                metros_value: "4",
                metros_label: "Metropolitan Models",
                links_value: "3,551",
                links_label: "Eligible Strategic Links",
                sample_value: "774",
                sample_label: "Count Locations Selected",
                rate_value: "~22%",
                rate_label: "Sampling Rate",
            },

            cta_heading: "Want methodology like this behind your transport decisions?",
            cta_button: "Get in Touch",
        },
        cordon_article: {
            title: "Israel's 2026 National Cordon & Screenline Survey",
            subtitle: "Models Round Table · Joint Model Validation",
            hero_text: "How I orchestrated the survey methodology and coordinated the placement of hundreds of count stations across Israel's transport authorities — Netivei Israel, Netivei Ayalon and the Jerusalem Transportation Master Plan Team — creating the first traffic count survey with full national coverage.",

            back_to_portfolio: "Back to Portfolio",
            project_team: "The Project",
            project_team_desc: "Led within the Ministry of Transport's 'Models Round Table' — the forum governing Israel's five strategic transport models. Every count line and station was agreed jointly with Netivei Israel, Netivei Ayalon and JTMT, inside one unified GIS framework. I led the methodology in collaboration with Dr. Ido Klein, Eng. Marcus Szeinuk and Prof. Shlomo Bekhor.",
            project_quote: "Five models, three authorities, one map. The entire survey lives in a single shared GeoPackage that every partner reviews, refines and executes from.",
            fresh_insights: "Case Study",

            blog_section: {
                title: "One Unified Map for Validating All of Israel's Strategic Transport Models",
                intro: "Cordon and screenline counts are the gold standard for validating transport models: strategic measurement lines are drawn across the road network, and every road crossing them gets counted. Previous Israeli surveys covered single metropolitan areas. The 2026 survey is the first with full national coverage — all five strategic models, one methodology, one shared map. My role: orchestrate the methodology and coordinate, with all partners, exactly where every count station goes.",

                map_title: "The Survey Map",
                map_desc: "28 cordon & screenline lines, 355 count stations, five model regions. Hover or tap a line for details, and use the legend to filter by region.",

                how_title: "How the Methodology Works",
                how_p1: "28 cordon and screenline lines were defined relative to the boundaries of the metropolitan and national models — closed rings ('cordons') around cities and metropolitan areas, and crossing lines ('screenlines') along natural or artificial barriers.",
                how_p2: "Every road crossing a line becomes a count station. Each candidate crossing was examined individually — questionable ones (minor local or agricultural roads) were explicitly resolved with the responsible authority, converging on 355 final stations.",
                how_p3: "The full map — lines, stations and model boundaries — lives in a single shared GeoPackage. Each authority reviewed its region, moved or confirmed stations, and the agreed version became the binding execution plan.",
                how_p4: "Strict timing rules preserve data consistency: all lines of a region are counted within a single two-month window, and each individual line within one or two days — so entry/exit balances can actually be verified.",

                coordination_title: "Orchestrating Three Authorities",
                coordination_text: "Each authority — Netivei Israel (national model), Netivei Ayalon (Tel Aviv, Haifa and Be'er Sheva models) and JTMT (Jerusalem) — executes the counts in its own territory, with its own contractors and budget. My work was making sure this decentralized execution produces one coherent national dataset: a standard station-placement methodology, a unified GIS data structure, shared vehicle classification, synchronized timing rules, and a clear escalation path to the Round Table for overlaps and disputes.",

                impact_title: "Why It Matters",
                impact_text: "Strategic transport models drive multi-billion shekel infrastructure decisions — and they are only trustworthy if periodically validated against reality. This survey creates the reference dataset for validating all of Israel's strategic models in a single coordinated cycle, designed to repeat every two years.",
            },

            map: {
                regions: {
                    national: "National",
                    telaviv: "Tel Aviv",
                    haifa: "Haifa",
                    jerusalem: "Jerusalem",
                    beersheva: "Be'er Sheva",
                },
                type_cordon: "Cordon",
                type_screenline: "Screenline",
                stations: "stations",
                km: "km",
                lines: "lines",
                hint: "Hover or tap a line · click a region to filter",
                select_prompt: "Select a corridor on the map",
                total_label: "Survey totals",
                points_note: "414 mapped count points incl. alternates",
                aria: "Interactive map of Israel's 2026 cordon and screenline traffic count survey",
                zoom_in: "Zoom in",
                zoom_out: "Zoom out",
                zoom_reset: "Reset zoom",
                zoom_hint: "Scroll or pinch to zoom · drag to pan · tap a line",
            },

            stats: {
                stations_value: "355",
                stations_label: "Count Stations",
                lines_value: "28",
                lines_label: "Cordon & Screenline Lines",
                km_value: "2,112",
                km_label: "Kilometers of Lines",
                models_value: "5",
                models_label: "Strategic Models",
            },

            cta_heading: "Need methodology orchestration across multiple agencies?",
            cta_button: "Get in Touch",
        },
        related_work: {
            heading: "More Case Studies",
            transit_title: "Public Transport Passenger Surveys",
            transit_desc: "Rail and bus surveys in one format, open to everyone.",
            cordon_title: "National Cordon & Screenline Survey",
            cordon_desc: "Coordinating 355 count stations across three transport authorities.",
            jerusalem_title: "Jerusalem Congestion Pricing Study",
            jerusalem_desc: "Simulation-based policy evaluation using MATSim.",
            google_title: "Digital Road Network Basemap",
            google_desc: "AI-native system for national travel-time measurement.",
            beersheva_title: "Beer Sheva Model Validation",
            beersheva_desc: "AI-native reconstruction and validation system.",
            counts_title: "Traffic Count Sampling Design",
            counts_desc: "Centrality-based sampling methodology, presented at ISTRC 2026.",
            brt_title: "BRT Corridor Analysis",
            brt_desc: "Agent-based Pink Line corridor simulation, powered by Replan.",
        },
        work_index: {
            title: "Case Studies & Projects",
            subtitle: "Research and consulting work in urban mobility simulation",
            description: "From national traffic surveys to working software: see the question, method and evidence behind my transport research and AI development projects.",
            back_home: "Back to Home",
            featured: "FEATURED",
            view_project: "View Project",
            categories: {
                simulation: "Simulation",
                analytics: "Analytics",
                policy: "Policy",
                ai: "AI"
            },
            projects: {
                transit: {
                    title: "Public Transport Passenger Surveys",
                    desc: "Rail-station and on-board bus surveys brought into one format, with two public viewers for exploring every station and line.",
                    tags: ["Survey Data", "Data Standards", "Public Viewers"],
                    status: "Live"
                },
                jerusalem: {
                    title: "Jerusalem Congestion Pricing Study",
                    desc: "Agent-based evaluation of congestion pricing and shared autonomous vehicles impact on urban mobility using MATSim simulation.",
                    tags: ["MATSim", "Policy Evaluation", "Congestion Pricing"],
                    status: "Published 2024"
                },
                google: {
                    title: "Digital Road Network Basemap",
                    desc: "A system for creating and validating road-network basemaps across four metropolitan areas, supporting the Ministry of Transport's travel-time measurements.",
                    tags: ["GIS", "Network Validation", "AI Development"],
                    status: "Live Project"
                },
                beersheva: {
                    title: "Beer Sheva Model Validation",
                    desc: "Rigorous blind reconstruction of metropolitan traffic model to validate simulation integrity for government approval.",
                    tags: ["Model Validation", "Quality Assurance", "Government"],
                    status: "Completed"
                },
                counts: {
                    title: "Traffic Count Sampling Design",
                    desc: "Centrality-based methodology that selects where to place traffic counts for validating Israel's four metropolitan strategic models. Presented at ISTRC 2026.",
                    tags: ["Network Science", "Sampling Design", "Model Validation"],
                    status: "ISTRC 2026"
                },
                brt: {
                    title: "BRT Corridor Analysis — Pink Line",
                    desc: "Agent-based simulation of the Pink Line BRT corridor with Replan and Netivei Ayalon. Corridor-level demand and modal shift analysis, run in-house — before any infrastructure decision is made.",
                    tags: ["BRT", "Agent-Based Simulation", "Replan"],
                    status: "In Progress"
                },
                cordon: {
                    title: "National Cordon & Screenline Survey 2026",
                    desc: "First full-national traffic count survey for the joint validation of Israel's five strategic transport models — 28 lines, 355 stations, one unified GIS methodology across three transport authorities.",
                    tags: ["GIS", "Methodology", "Multi-Agency Coordination"],
                    status: "In Progress · 2026"
                },
                ai_workflows: {
                    title: "AI-Enhanced Simulation Workflows",
                    desc: "Pioneering AI-Native development using Claude, Gemini and Codex to accelerate simulation pipelines and automate spatial SQL.",
                    tags: ["AI", "Automation", "Workflow Optimization"],
                    status: "Ongoing"
                }
            }
        }
    },
    he: {
        nav: {
            brand_name: "גולן בן-דור",
            about: "אודות",
            skills: "כישורים",
            work: "פרויקטים",
            knowledge: "מרכז ידע",
            publications: "פרסומים",
            contact: "צור קשר",
        },
        hero: {
            name: "ד\"ר גולן בן-דור",
            title: "חוקר תחבורה, נתונים ו-AI",
            headline_prefix: "מדע שמניע",
            headline_suffix: "ערים קדימה",
            description: "אני עובד עם רשויות תחבורה להערכת פרויקטים גדולים בתנאי אי-ודאות, באמצעות נתוני אמת, מודלים מבוססי סוכנים (MATSim) ובינה מלאכותית. בנוסף, אני מרצה לחברות על מינוף כלי AI להפיכת אתגרים מורכבים לתהליכי עבודה יעילים.",
            description_collaboration: "שיתופי פעולה נוכחיים כוללים את משרד התחבורה, נתיבי איילון, נתיבי ישראל, צוות תכנית אב לתחבורה ירושלים והלמ\"ס.",
            cta: "פרויקטים נבחרים"
        },
        trusted_by: "בשיתוף עם מובילי התעשייה",
        trusted_companies: {
            mot: "משרד התחבורה",
            netivei_israel: "נתיבי ישראל",
            netivei_ayalon: "נתיבי איילון",
            jerusalem_team: "צוות תכנית אב לתחבורה",
            cbs: "למ\"ס"
        },
        recognition: {
            label: "// הוקרה והישגים",
            subtitle: "למעלה מ-13 פרסים ומלגות הצטיינות אקדמיים ומקצועיים",
            awards: [
                {
                    year: "2022",
                    title: "Global Young Scientists Summit (GYSS)",
                    desc: "נבחר מתוך 1,700 מועמדים מכל העולם"
                },
                {
                    year: "2019",
                    title: "פורום פריצקר לערים גלובליות, שיקגו",
                    desc: "נבחר לייצג את אוניברסיטת תל אביב במשלחת סטודנטים גלובלית"
                },
                {
                    year: "2023",
                    title: "קרן מרדכי עופר",
                    desc: "מלגת הצטיינות לדוקטורט בתחום התחבורה, הקרקע והנוף"
                },
                {
                    year: "2019-2023",
                    title: "מכון \"שלמה שמלצר\" לתחבורה חכמה",
                    desc: "מלגת הצטיינות לחדשנות בתחום התחבורה החכמה, אוניברסיטת תל אביב"
                },
                {
                    year: "2020-2023",
                    title: "המרכז לחקר התחבורה החכמה בישראל (ISTRC)",
                    desc: "מלגת הצטיינות לעבודת הדוקטורט, טכניון"
                },
                {
                    year: "2021",
                    title: "סדנת עיר חכמה בווארית-ישראלית, מינכן",
                    desc: "נבחר להשתתף מטעם משרד הכלכלה של מדינת בוואריה"
                }
            ]
        },
        globe: {
            label: "// נוכחות גלובלית",
            title: "הרצאות וכנסים ב-16 ערים ברחבי העולם",
            cities: "שיקגו · סינגפור · מינכן · לונדון · שטוקהולם · ורשה · ליון · פורטו · לוון · וילנה · לימסול · מנצ'סטר · אורלנדו · ברלין · תל אביב",
            aria: "גלובוס אינטראקטיבי המציג ערים בהן הציג ד\"ר גולן בן-דור את מחקריו"
        },
        about: {
            title: "אודותיי",
            role_title: "אדריכל הזרימה",
            role_desc: "עם דוקטורט מאוניברסיטת תל אביב, אני מגשר על הפער בין אלגוריתמים תיאורטיים למציאות עירונית. עבודתי מתמקדת בהערכת מדיניות חסינה—הבטחה שהחלטות של מיליארדים יעמדו במבחן אי-הוודאות. בנוסף, אני מרצה לחברות על תהליכי עבודה מבוססי AI, ומלמד צוותים כיצד למנף כלי בינה מלאכותית מתקדמים להפוך אתגרים מורכבים לפתרונות אלגנטיים.",
            current_label: "כיום",
            current_role: "יועץ מורשה",
            current_org: "נתיבי איילון ומשרד התחבורה (באמצעות אשד)",
            current_label2: "כיום",
            current_role2: "יועץ ומרצה לתהליכי AI",
            current_org2: "הדרכות והכשרות ארגוניות",
            past_label: "2016 - 2023",
            past_role: "חוקר סימולציה תחבורתית",
            past_org: "המעבדה לגיאו-סימולציה, אונ' ת\"א",
            past_label2: "2023",
            past_role2: "מרצה אקדמי (GIS)",
            past_org2: "אוניברסיטת תל אביב",
            skills_title: "ארסנל טכני",
            skills_desc: "טכנולוגיות ליבה לסימולציה וניתוח:",
            phd_title: "מחקר דוקטורט",
            phd_desc: "\"נלחמים בגודש: הערכת מדיניות תחבורתית רובסטית במודל סימולציה רב-אמצעי מבוסס סוכנים\"",
            msc_title: "עבודת מוסמך",
            msc_desc: "\"הערכת ההשפעה של נתיבי תחבורה ציבורית על מצב התנועה העירוני באמצעות מודל מבוסס סוכנים\""
        },
        work: {
            title: "פרויקטים נבחרים",
            status_live: "בשידור חי",
            status_completed: "הושלם",
            status_validation: "ולידציה",
            status_ongoing: "תהליך רץ",
            google_title: "ניתוח Google Maps",
            google_desc: "תכנון אסטרטגי עבור משרד התחבורה. שימוש במאגרי מידע עצומים לניתוח גודש בזמן אמת ואופטימיזציה של מערכי ספירת תנועה.",
            google_role: "תפקיד: מוביל מתודולוגי, יועץ טכני",
            google_link: "צפה בניתוח ←",
            jerusalem_title: "תוכנית אב ירושלים",
            jerusalem_desc: "הערכת אסטרטגיות \"המקל והגזר\" לירושלים. הממצאים הראו כיצד אגרות גודש מייצבות את ההשפעה של רכבים אוטונומיים שיתופיים על השימוש בתחבורה ציבורית.",
            jerusalem_link: "צפה בסימולציה ←",
            blind_title: "שחזור 'עיוור' - באר שבע",
            blind_desc: "שחזור ריגורוזי בתנאי \"עיוורון\" של תוצאות מודל התנועה בבאר שבע, לאימות שלמות ודיוק הסימולציה לאישור ממשלתי.",
            blind_link: "צפה במתודולוגיה ←",
            status_simulation: "סימולציה",
            status_research: "ISTRC 2026",
            counts_title: "תכנון מדגם ספירות תנועה",
            counts_desc: "איפה כדאי לעיר לספור את התנועה שלה? מתודולוגיה מבוססת מדע רשתות שפותחה במשרד התחבורה ובוחרת בדיוק אילו מקטעים לספור לאימות המודלים המטרופוליניים של ישראל.",
            counts_link: "צפה במחקר ←",
            brt_title: "ניתוח פרוזדור BRT",
            brt_desc: "סימולציה מבוססת סוכנים של פרוזדור ה-BRT של הקו הוורוד, מבוססת Replan ובשיתוף נתיבי איילון. ניתוח ביקושים ומעבר בין אמצעי תחבורה ברמת הפרוזדור — בתוך הארגון, לפני כל החלטת תשתית.",
            brt_link: "צפה במקרה הבוחן ←",
            status_survey: "ארצי · 2026",
            cordon_title: "סקר חיץ וחגורה ארצי",
            cordon_desc: "סקר ספירות התנועה הארצי הראשון בכיסוי מלא לתיקוף חמשת המודלים האסטרטגיים של ישראל. הובלתי את המתודולוגיה ותיאמתי 355 תחנות ספירה בין נתיבי ישראל, נתיבי איילון וצוות תכנית אב לתחבורה.",
            cordon_link: "לצפייה במפה ←",
            ai_title: "תהליכים מועצמי AI",
            ai_desc: "פיתוח מבוסס בינה מלאכותית (AI-Native) באמצעות Claude, Gemini ו-Codex להאצת תהליכי סימולציה ואוטומציה של שאילתות מרחביות מורכבות.",
            ai_link: "למד עוד ←",
            all_work_title: "כל מקרי הבוחן",
            all_work_desc: "עיינו באינדקס המלא של הפרויקטים ומקרי הבוחן — מתודולוגיה, רשויות, סטטוס ותגיות לכל אחד.",
            all_work_link: "לכל הפרויקטים ←"
        },
        knowledge: {
            title: "מרכז ידע",
            tv_tag: "ראיון טלוויזיוני",
            tv_title: "תחבורה ציבורית בעתיד",
            tv_desc: "ראיון בחדשות ערוץ 13 על עתיד התחבורה הציבורית והניידות העירונית.",
            tv_link: "https://13tv.co.il/item/news/domestic/internal/public-transportation-1255544/",
            podcast_tag: "פודקאסט וידאו",
            podcast_title: "תהליכי עבודה מבוססי AI",
            podcast_ep: "מינוף כלי בינה מלאכותית לפתרון בעיות מורכבות",
            podcast_link: "צפה בפרק",
            news: [
                {
                    tag: "עיתונות",
                    title: "\"מחקר: אגרת הגודש בירושלים חתכה את הפקקים ברבע.\"",
                    source: "כתבה בכלכליסט",
                    image: "/article news.jpg",
                    link: "https://www.calcalist.co.il/local_news/article/ry11iv5cz0",
                    isLong: true,
                    scrollDepth: '-20%',
                    duration: 15000,
                    disableMobileScroll: true,
                    mobileTitle: "מחקר: אגרת הגודש חתכה את הפקקים ברבע.",
                    mobileImageClassName: "h-full object-cover object-right-top md:h-auto md:object-center",
                },
                {
                    tag: "עיתונות",
                    title: "כמו אוטובוס, רק ריק ולא זז: המחקר שחושף את חוסר היעילות של התחבורה החכמה",
                    source: "כתבה ב-TheMarker",
                    image: "/article news 2.jpg",
                    link: "https://www.themarker.com/dynamo/cars/2020-02-19/ty-article/.premium/0000017f-e0f6-d38f-a57f-e6f6deb60000",
                    isLong: true,
                    scrollDepth: '-55%',
                    duration: 10000,
                    scrollDuration: 8000, // Scroll in 8s, pause 2s before next slide
                    disableMobileScroll: true,
                    overlayGradient: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)', // Lighter gradient
                    mobileTitle: "חוסר יעילות בתחבורה חכמה",
                },
                {
                    tag: "עיתונות",
                    title: "ממש מעבר לפינה: האוטובוס יגיע בדיוק מתי שאתם צריכים",
                    source: "כתבה ב-Mako",
                    image: "/article news 3.jpg",
                    link: "https://www.mako.co.il/nexter-internet/developments/Article-e34ae227f71af51006.htm",
                    isLong: true,
                    scrollDepth: '-80%',
                    duration: 60000,
                    mobileTitle: "האוטובוס יגיע בדיוק בזמן",
                }
            ],
            publications_tag: "פרסומים מדעיים",
            view_all_publications: "לכל הפרסומים ←",
            papers: {
                robust_title: "הערכת מדיניות חסינה",
                robust_desc: "הערכה מבוססת-סוכנים של אגרות גודש ומחירי חניה במרכז ירושלים. תרחישי MATSim מראים כיצד אגרות מפחיתות גודש ופליטות ומעודדות מעבר מתחבורה פרטית.",
                robust_meta: "Transportation Research Part A • 2024",
                scale_title: "מודלים מבוססי סוכנים בקנה מידה רחב",
                scale_desc: "מסגרת מקבילית לסימולציית תנועה עירונית בקנה מידה רחב ב-MATSim. חלוקה אוטומטית של הרשת לאיזון עומסים וצמצום סנכרון.",
                scale_meta: "Simulation Modelling Practice and Theory • 2023",
                downscaling_title: "צמצום אוכלוסייה ב-MATSim",
                downscaling_desc: "בחינת צמצום (Downscaling) ב-MATSim באמצעות השוואת אוכלוסיות מלאות ודגומות. מראה אילו אחוזי דגימה משמרים סטטיסטיקות תנועה מרכזיות.",
                downscaling_meta: "Simulation Modelling Practice and Theory • 2021"
            }
        },
        contact: {
            title: "בואו נדבר",
            desc: "פתוח לייעוץ בנושאי מודלים לאומיים ומטרופוליניים, תשתיות נתונים לאנליטיקת ניידות, הרצאות בנושא AI ושיתופי פעולה מחקריים.",
            phone: "052-293-7463",
            phone_label: "קו ישיר //",
            resume: "קורות חיים",
            footer: "© 2026 גולן בן-דור."
        },
        footer_links: {
            accessibility: "הצהרת נגישות",
            privacy: "מדיניות פרטיות",
        },
        accessibility: {
            back_home: "חזרה לפורטפוליו",
            last_updated: "עודכן לאחרונה: דצמבר 2026",
            title: "הצהרת נגישות",
            subtitle: "המחויבות שלנו לגישה דיגיטלית שוויונית",
            commitment_label: "המחויבות שלנו",
            commitment_title: "גישה שווה לכולם",
            commitment_text: "ד״ר גולן בן-דור מחויב להנגשת אתר זה לכלל המשתמשים, לרבות אנשים עם מוגבלות, בהתאם לחוק שוויון זכויות לאנשים עם מוגבלות (תשנ״ח-1998) ותקנות הנגישות מכוחו, ובהתאם לתקן הישראלי ת״י 5568 (WCAG 2.0 רמה AA).",
            done_label: "מאפייני נגישות",
            done_title: "מה ביצענו",
            done_items: [
                "כל התמונות כוללות טקסט חלופי תיאורי",
                "פקדי ניווט ואלמנטים אינטראקטיביים כוללים תוויות ARIA",
                "ניגודיות צבעים עומדת בדרישות WCAG 2.0 רמה AA",
                "ניווט מלא במקלדת",
                "תמיכה מלאה בעברית (RTL) ובאנגלית (LTR)",
                "אנימציות רקע דקורטיביות מושבתות כאשר המשתמש הפעיל את הגדרת \"הפחת תנועה\" במערכת ההפעלה",
                "תאימות עם קוראי מסך מובילים (NVDA, VoiceOver)",
            ],
            exceptions_label: "מגבלות ידועות",
            exceptions_title: "תאימות חלקית — חריגים מתועדים",
            exceptions_text: "לאלמנטים הבאים מגבלות נגישות חלקיות. הם מפורטים כאן לשם שקיפות מלאה:",
            exceptions_items: [
                "סרטוני רקע דקורטיביים (צילומי כנסים, קטעי סימולציה) אינם כוללים כתוביות",
                "העיר התלת־ממדית בעמוד הבית היא חזותית בלבד. את השעה אפשר לקבוע במחוון הנגיש למקלדת, שמקריא את השעה ואת הסיכום, אך הספירה במקטע דרך בודד מופיעה רק בהצבעה בעכבר. בעמוד הפרויקט של ירושלים יש בורר מקטעים וטבלה שעתית",
                "שאר הסצנות התלת־ממדיות (תצוגות הפרויקטים, שלבי ה־AI, ספריית המסמכים והכביש שבסוף העמוד) הן חזותיות בלבד. מה שכל אחת מציגה כתוב לידה, את שלבי ה־AI אפשר לבחור בכפתורים, והשהיית האנימציה עוצרת את כולן",
                "סרטוני הראיונות, הפודקאסט וההרצאות (המופעלים לפי בחירה) אינם כוללים רצועת כתוביות; השמע המקורי בעברית ולצד הנגן מופיע תקציר טקסטואלי של כל סרטון",
                "חלק מאנימציות הטקסט בסעיף הגיבור אינן כוללות מקבילה לקוראי מסך — הטקסט הסטטי קיים תמיד ב-DOM",
                "פוסטר הכנס ISTRC 2026 מוצג כתמונה; תוכנו המלא אינו זמין בנפרד כתמליל טקסט נגיש",
            ],
            coordinator_label: "רכז נגישות",
            coordinator_title: "יצירת קשר בנושאי נגישות",
            coordinator_text: "לדיווח על בעיית נגישות, לבקשת תוכן בפורמט נגיש, או לסיוע בניווט באתר, אנא פנו אל:",
            coordinator_name: "ד״ר גולן בן-דור",
            coordinator_phone: "+972-52-293-7463",
            coordinator_email: "golanbendor@gmail.com",
            coordinator_response: "אנו שואפים להשיב לכל פנייה בנושאי נגישות תוך 5 ימי עסקים.",
        },
        privacy: {
            back_home: "חזרה לפורטפוליו",
            last_updated: "עודכן לאחרונה: ספטמבר 2026",
            title: "מדיניות פרטיות",
            subtitle: "פשוט וכנה",
            overview_label: "סקירה כללית",
            overview_title: "אנחנו לא אוספים כלום",
            overview_text: "אתר זה (drbendor.com) אינו אוסף, מאחסן או מעבד מידע אישי כלשהו של מבקריו. אין טפסי יצירת קשר, אין הרשמה לחשבון, אין ניוזלטר, ואין עוגיות מעקב המוטמעות על ידי אתר זה.",
            data_label: "איסוף מידע",
            data_title: "מידע אישי",
            data_text: "אין. זהו אתר פורטפוליו סטטי. ביקור באתר זה אינו מביא לאיסוף או אחסון של מידע אישי כלשהו על ידינו.",
            cookies_label: "עוגיות",
            cookies_title: "מדיניות עוגיות",
            cookies_text: "אתר זה אינו מציב עוגיות משלו — לא עוגיות מעקב, לא אנליטיקה, ולא שיווק. שימו לב שסרטוני YouTube המוטמעים באתר עשויים להציב עוגיות משלהם (ראו שירותי צד שלישי בהמשך). העדפת התצוגה שלכם (בהיר/כהה) נשמרת באחסון המקומי של הדפדפן בלבד ואינה נשלחת לשום מקום. סרטוני YouTube נטענים רק כשבוחרים להפעיל אותם.",
            hosting_label: "אחסון",
            hosting_title: "יומני תשתית",
            hosting_text: "אתר זה מתארח בשרותי Vercel. כחלק מהפעלה תקינה של התשתית, Vercel עשויה לאסוף יומני גישה סטנדרטיים (כתובת IP, סוג דפדפן, כתובת URL שנבקשה) לצרכי תשתית ואבטחה. מידע זה נאסף על ידי Vercel ולא על ידינו, ומוסדר במדיניות הפרטיות של Vercel.",
            hosting_link_text: "מדיניות הפרטיות של Vercel ←",
            hosting_link_url: "https://vercel.com/legal/privacy-policy",
            links_label: "קישורים חיצוניים",
            links_title: "שירותי צד שלישי",
            links_text: "אתר זה מכיל קישורים לשירותים חיצוניים כגון WhatsApp, LinkedIn, GitHub, Google Scholar ומפרסמים אקדמיים. האתר גם מטמיע סרטוני YouTube; בעת הפעלתם, YouTube עשויה להציב עוגיות בדפדפן שלך, הכפופות למדיניות הפרטיות של Google. לשירותים אלה מדיניות פרטיות משלהם. איננו אחראים לנהלי הנתונים שלהם.",
            contact_label: "שאלות",
            contact_title: "יצירת קשר",
            contact_text: "לכל שאלה הנוגעת לפרטיות:",
            contact_email: "golanbendor@gmail.com",
            contact_phone: "+972-52-293-7463",
        },
        carousel: [
            {
                tag: "פגישה אסטרטגית",
                title: "שותפות גוגל-משרד התחבורה",
                desc: 'הצגת פלטפורמת ניטור תנועה ארצית',
                image: "/key note 5.jpg"
            },
            {
                tag: "נאום מרכזי",
                title: "פסגת ערים חכמות 2024",
                desc: 'דובר מרכזי: "עירוניות מונעת נתונים"',
                image: "/key note 1.jpg",
                bgPosition: '25% top'
            },
            {
                tag: "וידאו קורס",
                title: "קורס מידול MATSim מתקדם",
                desc: 'מפגש לימודי: יסודות סימולציית תחבורה',
                videoFile: "/Golan%20Course%201.mp4"
            },
            {
                tag: "וידאו",
                title: "ISTRC 2021",
                desc: 'הרצאה: "סימולציה של תחבורה שיתופית (אוטונומית) לפי דרישה"',
                image: "/key note 4.jpg",
                youtubeId: "3inUnuxH_W0",
                startTime: 23
            },
            {
                tag: "כנס",
                title: "מפגש משתמשי MATSim",
                desc: 'הצגת מחקר: "הערכת מדיניות חסינה בירושלים"',
                image: "/key note 4.jpg"
            },
            {
                tag: "פאנל",
                title: "מרכז חדשנות בתחבורה",
                desc: 'פאנל מומחים: "עתיד הסימולציה"',
                image: "/key note 2.jpg",
                bgPosition: '25% top'
            },
            {
                tag: "סדנה",
                title: "כנס עתיד עירוני",
                desc: 'הובלת סדנה: "סוכנים של שינוי"',
                image: "/key note 3.jpg",
                bgPosition: 'center',
                mobileBgPosition: 'top right'
            },
            {
                tag: "וידאו קורס",
                title: "קורס GIS באוניברסיטת תל אביב",
                desc: 'הרצאה אקדמית: מערכות מידע גאוגרפיות',
                videoFile: "/Golan%20Course%202.mp4",
                videoPosition: "center 85%"
            },
            {
                tag: "הצגה",
                title: "אסטרטגיה תחבורתית לאומית",
                desc: 'הצגת מסגרות מידול מתקדמות',
                image: "/key note 6.jpg"
            },
            {
                tag: "פוסטר",
                title: "כנס ISTRC 2026",
                desc: 'דגימה מבוססת מרכזיות לאימות ספירות תנועה',
                image: "/key note 7.jpeg"
            },
            {
                tag: "הרצאה",
                title: "כנס ISTRC 2026",
                desc: 'מ-Google Routes לקטעי כביש: ניטור זמני נסיעה רציף',
                image: "/key note 8.jpeg"
            }
        ],
        jerusalem_article: {
            title: "הערכת מדיניות מבוססת סימולציה של תמריצים כספיים להפחתת השימוש ברכב פרטי בירושלים",
            subtitle: "פורסם ב-Transportation Research Part A",
            hero_text: "כיצד אגרת גודש ומדיניות חניה עשויות לשנות את הנסיעה בירושלים? בנינו ותיקפנו מודל MATSim כדי לבחון את ההשפעות לפני היישום. באחד מתרחישי המחקר, אגרה יומית של כ־10 אירו הפחיתה את כניסת הרכבים ב־25%.",
            study_highlight: "במחקרנו הקמנו ותיקפנו סימולציה מבוססת סוכנים רב-אמצעית של ירושלים באמצעות MATSim, ובחנו כיצד אגרות גודש ותמחור חניה יכולים להשפיע משמעותית על זרימת התנועה במרכז העיר.",
            study_finding: "בתרחיש שנבחן במודל, אגרה יומית של כ־10 אירו הפחיתה את כניסת הרכבים ב־25%. זו תוצאת סימולציה, ולא שינוי שנמדד לאחר יישום מדיניות. שילוב אגרת גודש ותמחור חניה הפחית גם את הכדאיות של נסיעות בתוך העיר.",

            // Page UI
            back_to_portfolio: "חזרה לפורטפוליו",
            research_team: "צוות המחקר",
            research_team_desc: "גולן בן־דור, ד\"ר עדו קליין, ד\"ר אלכסיי אוגולנקו, פרופ' ערן בן־אליה ופרופ' יצחק בננסון, בשיתוף צוות תכנית אב לתחבורה ירושלים.",
            research_quote: "יחד עם עמיתיי ד\"ר עדו קליין, ד\"ר אלכסיי אוגולנקו, פרופ' ערן בן-אליה ופרופ' יצחק בננסון, יצאנו למסע לחקור פתרונות חדשניים...",
            fresh_insights: "תובנות חדשות",
            cta_heading: "מוכנים לצלול לעומק?",

            blog_section: {
                title: "האם תמחור יכול להפחית גודש בלי להחליש את התחבורה הציבורית?",
                intro: "שירותי ניידות חדשים עשויים למשוך נוסעים מהאוטובוס, ולא רק מהרכב הפרטי. המחקר בחן כיצד רכבים אוטונומיים שיתופיים, אגרת גודש ותמחור חניה משפיעים זה על זה ברשת התחבורה של ירושלים.",

                contribution_title: "התרומה שלנו",
                contribution_p1: "ייצגנו ב־MATSim את הנוסעים ואת הנסיעות היומיות שלהם. כל נוסע במודל יכול להתאים את המסלול ואת אמצעי התחבורה לשינויים בעלויות ובתנאי הרשת, וכך אפשר להשוות חלופות מדיניות באותה מערכת תחבורה.",
                contribution_p2: "השווינו שירותי רכב אוטונומי שיתופי, אגרת גודש ותמחור חניה, בנפרד ובשילוב. המודל מאפשר לבחון את היתרונות והמחירים של כל חלופה לפני שמיישמים אותה.",
                contribution_p3: "המודל שלנו הראה שהכנסת רכבים אוטונומיים שיתופיים לבד (\"הגזר\") עלולה להסיט אנשים מתחבורה ציבורית. עם זאת, הוספת \"מקל\" כמו אגרת גודש/תמחור חניה יוצרת איזון בשימוש בשניהם.",
                contribution_p4: "באופן מעניין, הקלת התנועה באזורים שבהם יש אגרת גודש יכולה באופן פרדוקסלי למשוך יותר רכבים פרטיים.",

                impact_title: "למה זה חשוב",
                impact_text: "השילוב בין אמצעי המדיניות חשוב יותר מכל אמצעי בנפרד. המודל מסייע למתכננים להשוות השפעות על השימוש ברכב ובתחבורה הציבורית, כולל תגובות לא צפויות, לפני בחירת מדיניות תמחור.",

                video_title: "לראות את זה בעיניים",
                video_desc: "יצרתי סימולציית וידאו כדי לייצג ויזואלית את המודל (Via by Simunto).",
            },

            cta_button: "לקריאת המאמר המלא",
            cta_link: "https://linkinghub.elsevier.com/retrieve/pii/S0965856424001095"
        },
        google_article: {
            title: "בניית מפת בסיס דיגיטלית של רשת הכבישים בישראל",
            subtitle: "משרד התחבורה · פרויקט זמני נסיעה ארצי",
            hero_text: "כך בניתי מערכת ברמת production שיוצרת מפות בסיס דיגיטליות ומדויקות של רשתות כבישים עירוניות — התשתית למדידת זמני נסיעה אמיתיים בערים הגדולות בישראל.",

            back_to_portfolio: "חזרה לתיק העבודות",
            project_team: "הפרויקט",
            project_team_desc: "פותח עבור אגף תכנון תחבורתי במשרד התחבורה, בשיתוף עם צוות תכנית אב לתחבורה ירושלים (JTMT) ובשיתוף פעולה עם אינג׳ מרכוס סניוק וד\"ר עדו קליין.",
            project_quote: "כל מדידת זמן נסיעה טובה בדיוק כמו המפה שמתחתיה. המערכת הזו מוודאת שהמפה נכונה.",
            fresh_insights: "מקרה בוחן",

            blog_section: {
                title: "מרשת כבישים גולמית למפת בסיס מוכנה לייצור",
                intro: "כדי למדוד איך תנועה באמת זורמת בעיר, צריך קודם כל מפה דיגיטלית מדויקת של כל מקטע כביש — בכל כיוון נסיעה. מפות מדף לא מדויקות מספיק לזה. אז בניתי מערכת שיוצרת את 'מפות הבסיס' האלה מאפס, עבור תל אביב, ירושלים, חיפה ובאר שבע.",

                how_title: "איך זה עובד",
                how_p1: "בתחילת התהליך, רשת הכבישים של העיר נטענת ומפורקת למקטעים מכווּנים — רחוב דו-סטרי הופך לשני קטעים חד-סטריים נפרדים, כל אחד עם מזהה ייחודי משלו.",
                how_p2: "כל מקטע מושווה מול מסלולי נסיעה מהעולם האמיתי. המערכת מודדת אוטומטית עד כמה שתי הגאומטריות תואמות, ומסמנת כל אי-התאמה.",
                how_p3: "ממשק בקרה ויזואלי ייעודי מאפשר לאנליסט לבחון כל מקטע מסומן על מפה אינטראקטיבית, לתקן אותו בכמה לחיצות — להזיז נקודות קצה, להוסיף נקודות מעבר, לבדוק מחדש — ולאשר. קיצורי מקלדת הופכים בקרה של מאות מקטעים למהירה.",
                how_p4: "התוצאה: מפת בסיס מאומתת ומוכנה לייצוא, שמזינה את מערכת מדידת זמני הנסיעה הארצית.",

                ai_title: "פיתוח AI-Native מקצה לקצה",
                ai_text: "את כל המערכת הזו — עיבוד הנתונים, ממשק הבקרה האינטראקטיבי, חבילת הבדיקות האוטומטיות וההטמעה בסביבת הייצור — בניתי בשיטות עבודה AI-Native עם כלים כמו Claude ו-Codex. ה-AI לא רק כתב קטעי קוד; הוא הניע את כל המחזור: ארכיטקטורה, מימוש, בדיקות אוטומטיות והקשחה לייצור. זו בדיוק שיטת העבודה שאני מלמד בהרצאות ובייעוץ ה-AI שלי.",

                impact_title: "למה זה חשוב",
                impact_text: "רשת דרכים עקבית היא הבסיס לפרשנות של מדידות זמני נסיעה. התהליך מציג אי־התאמות במסלולים, תומך בבדיקה ובתיקון, ומפיק מפת בסיס לייצוא בתהליך שניתן לחזור עליו.",

                video_title: "המערכת בפעולה",
                video_desc: "הדגמה של תהליך יצירת מפת הבסיס והבקרה עליה.",
            },

            stats: {
                cities_value: "4",
                cities_label: "מטרופולינים",
                production_value: "LIVE",
                production_label: "בסביבת ייצור",
            },

            cta_heading: "רוצים תהליכי עבודה AI-Native כאלה בארגון שלכם?",
            cta_button: "צרו קשר",
        },
        beersheva_article: {
            title: "מערכת אימות מודל באר שבע",
            subtitle: "נתיבי איילון · בקרת איכות מודל תחבורה",
            hero_text: "כך בניתי מערכת AI-Native לשחזור, אימות ואריזת פלטי מודל תחבורה מלאים — ומסרתי אותה כלי מוכן לשימוש ללקוח.",

            back_to_portfolio: "חזרה לתיק העבודות",
            project_team: "הפרויקט",
            project_team_desc: "פותח עבור נתיבי איילון כחלק מתהליך הסמכת מודל התחבורה המטרופוליני של באר שבע, לאפשר בקרת איכות קפדנית של פלטי המודל לפני הגשה לממשלה.",
            project_quote: "אי אפשר לאשר מודל שלא ניתן לאמת. המערכת הזו הופכת את האימות למהיר, חוזר ושקוף.",
            fresh_insights: "מקרה בוחן",

            blog_section: {
                title: "מפלט גולמי של המודל לתוצר מאומת ומאורז",
                intro: "פלטי מודל תחבורה הם מורכבים — עשרות טבלאות, אלפי שורות, מספר תקופות זמן. בדיקה ידנית שלהן מול יעדים לוקחת שבועות ורגישה לשגיאות. בניתי מערכת שעושה את זה אוטומטית, ונמסרת כלי מוכן לשימוש.",

                how_title: "איך זה עובד",
                how_p1: "המערכת קוראת פלטי מודל גולמיים — שיוכי רשת כבישים, נסיעות תחבורה ציבורית, נתוני קווים — ומשחזרת כל טבלת דוח נדרשת בשימוש בנוסחאות המדויקות מתיעוד המפרט של המודל.",
                how_p2: "כל טבלה משוחזרת מושווית אוטומטית מול היעד הרשמי. המערכת מסמנת כל אי-התאמה — שורות חסרות, שורות עודפות, הפרשי ערכים מעל סבילות — ומפיקה דוח diff מפורט.",
                how_p3: "לוח בקרה מקצועי ב-Streamlit מאפשר לאנליסט לסקור כל טבלה, לעבור בין תקופות זמן (בוקר, שעות עסק, אחר הצהריים), לסנן לפי מצב התאמה, ולבחון הבדלים ברמת תא בודד עם צביעה חכמה.",
                how_p4: "כל המערכת אורזה כתוצר עצמאי ונמסרה ללקוח — כולל כל הקלטים, הסקריפטים, הממשק והתיעוד — כדי שיוכלו להפעיל אותה באופן עצמאי בכל עת.",

                ai_title: "פיתוח AI-Native",
                ai_text: "מנוע השחזור, חבילת הבדיקות, הממשק ותהליך האריזה כולם נבנו בפיתוח AI-Native עם Claude ו-Codex. לא רק יצירת קוד — פיתוח מחזור מלא: תכנון ארכיטקטורה, מימוש איטרטיבי, בדיקות אוטומטיות והקשחה לייצור. זו שיטת העבודה שאני מלמד.",

                impact_title: "למה זה חשוב",
                impact_text: "שחזור עצמאי מאפשר לבחון ולאמת את פלטי המודל. המערכת מציגה שורות חסרות ופערים מספריים, לצד שיטות החישוב וקובצי המקור לצורך בדיקה. הפערים שסומנו נשארים גלויים עד שמקורם מובן.",

                video_title: "המערכת בפעולה",
                video_desc: "הדגמה של לוח הבקרה לשחזור וממשק האימות.",
            },

            stats: {
                tables_value: "22",
                tables_label: "טבלאות שוחזרו",
                periods_value: "3",
                periods_label: "תקופות זמן אומתו",
            },

            cta_heading: "רוצים כלים AI-Native כאלה לפרויקט התחבורה שלכם?",
            cta_button: "צרו קשר",
        },
        counts_article: {
            title: "איפה כדאי לעיר לספור את התנועה שלה?",
            subtitle: "משרד התחבורה · ISTRC 2026",
            hero_text: "איפה נכון לספור תנועה במטרופולין כשאי אפשר לספור בכל כביש? הובלתי פיתוח שיטה מבוססת מרכזיות לתעדוף מקטעים מתאימים בתוך אזורי תנועה, כתמיכה בסקר מעשי לתיקוף מודל תחבורה אסטרטגי.",

            back_to_portfolio: "חזרה לתיק העבודות",
            project_team: "המחקר",
            project_team_desc: "פותח באגף לתכנון מערכתי (מנהלת \"אשד\") במשרד התחבורה יחד עם אינג׳ מרכוס סניוק וד\"ר עדו קליין, בשיתוף פרופ' שלמה בכור מהטכניון. הוצג כפוסטר בכנס ISTRC 2026.",
            project_quote: "כשאי אפשר למדוד בכל כביש, ההחלטה איפה לספור צריכה להיות ברורה, מוסברת וניתנת לשחזור.",
            fresh_insights: "זרקור מחקרי",

            blog_section: {
                title: "מהנחיות מעורפלות לאלגוריתם שקוף",
                intro: "תקציב הסקר, הציוד ותנאי השטח מגבילים את מספר הכבישים שאפשר למדוד. המשימה היא לבחור מיקומים מועילים ברחבי הרשת המטרופולינית. התהליך משלב מרכזיות ברשת, כללי כשירות ובחירה בתוך אזורי תנועה, כדי להפוך את ההחלטה לשקופה וניתנת לשחזור.",

                how_title: "איך האלגוריתם עובד",
                how_p1: "מגדירים מקטעים המתאימים לספירה: סיווג הדרך, הנגישות ואורך המקטע מגבילים את המיקומים שניתן לבחור. הרשת המשמשת לחישוב מסלולים והמקטעים הכשירים לסקר ממלאים תפקידים שונים.",
                how_p2: "מחשבים מרכזיות ביניים: מאתרים מסלולים קצרים לפי זמני נסיעה וצוברים את תרומתם למקטעים שדרכם הם עוברים. המדד מתאר את מבנה הרשת, ולא נפח תנועה שנמדד בשטח.",
                how_p3: "מיישמים מגבלות על מרחק הנסיעה לפי סיווג הדרך. הן קובעות אילו נסיעות תורמות למרכזיות של מקטע ומסייעות לייצג חיבורים מטרופוליניים. כך גם זמן הנסיעה וגם המרחק משפיעים על התוצאה.",
                how_p4: "בוחרים בתוך אזורי תנועה: מדרגים את המקטעים הכשירים לפי מרכזיות ומיישמים את יעד הדגימה. הייצוא הנוכחי משתמש ביעד של 20% בכל אזור, עם עיגול וכללי מינימום; לכן השיעור הכולל עשוי להיות גבוה מ־20%.",
                how_p5: "בוחנים את המדגם המוצע בהקשר המרחבי והתפעולי. אזורים ללא מקטעים כשירים ומקטעים שנבחרו מחוץ לגבולות האזורים מוצגים במפורש, בלי להסתירם מאחורי טענה לכיסוי מלא.",

                maps_title: "ארבעה מטרופולינים, אלגוריתם אחד",
                maps_intro: "המתודולוגיה יושמה על ארבעת המודלים האסטרטגיים המטרופוליניים של ישראל. בסך הכל נבחרו 774 נקודות ספירה מתוך 3,551 מקטעים מטרופוליניים כשירים — כ-22%, בערך החמישית המובילה בכל אזור תנועה. כל מפה מציגה את המקטעים שנבחרו זוהרים מעל אזורי התנועה של המודל, צבועים לפי ציון מרכזיות הביניים.",
                legend_low: "מרכזיות נמוכה",
                legend_high: "מרכזיות מרבית",
                metro_telaviv: "תל אביב",
                metro_jerusalem: "ירושלים",
                metro_haifa: "חיפה",
                metro_beersheva: "באר שבע",
                map_links_label: "מקטעים",
                map_eligible_label: "מקטעים מטרופוליניים כשירים",
                map_selected_label: "נבחרו",
                map_road_label: "כביש",
                map_centrality_label: "מרכזיות",
                map_length_label: "אורך",
                map_unnamed: "מקטע ללא שם",
                map_select_prompt: "רחפו מעל מקטע זוהר כדי לראות איזה כביש זה ועד כמה הוא מרכזי ברשת.",
                map_hint: "רחפו או הקישו על מקטע לפרטים · החליפו מטרופולין בכפתורים",
                map_aria: "מפה אינטראקטיבית של נקודות ספירת התנועה שנבחרו, צבועות לפי מרכזיות ביניים",
                map_zoom_in: "התקרבות",
                map_zoom_out: "התרחקות",
                map_zoom_reset: "איפוס זום",
                map_zoom_hint: "גלגלו או צבטו לזום · גררו להזזה · הקישו על מקטע",

                science_title: "המדע, בפשטות",
                science_p1: "מרכזיות ביניים בוחנת באיזו תדירות מקטע דרך נמצא במסלולים הקצרים ברשת. כאן, מסלול קצר הוא מסלול בעל זמן נסיעה מחושב נמוך. החישוב מוגבל־המרחק מזכה מקטעים בהתאם למרחק הנסיעה ולסיווג הדרך. סולם הצבע במפה הוא בחירת תצוגה ואינו משנה את בחירת המדגם.",
                science_p2: "בכל אזור תנועה מדורגים המקטעים הכשירים לפי מרכזיות, ויעד דגימה הניתן להגדרה קובע כמה מהם ייבחרו. כך משולבת חשיבות המקטעים ברשת עם פיזור מרחבי, בעוד ישימות הספירה בשטח ומשאבי הסקר נשארים חלק מתהליך התכנון.",
                science_formula: "לכל אזור:  בחר את 20% המקטעים המובילים מסוגים 4–5, מדורגים לפי Cᵦ(e)",
                science_formula_explainer: "Cᵦ(e) היא מרכזיות המקטע, המחושבת ממסלולים המשוקללים לפי זמן נסיעה ומוגבלים לפי מרחק הנסיעה וסיווג הדרך. הבחירה נעשית מתוך המקטעים הכשירים בכל אזור, עם עיגול וכללי מינימום. המרכזיות אינה תחזית לנפח התנועה.",
                demo_caption: "צפו בזה חי: בכל רגע נדלק המסלול הקצר ביותר בין שני אזורים אקראיים. מקטע אחד נחצה שוב ושוב — הגשר בין שני חצאי הרשת. זו מרכזיות ביניים גבוהה.",
                demo_share_suffix: "מכלל המסלולים הקצרים עוברים במקטע הזה",
                demo_hint: "רחפו מעל מקטע כדי לראות את הנתח שלו",
                demo_route_word: "מסלול",

                poster_title: "הוצג בכנס ISTRC 2026",
                poster_desc: "המתודולוגיה הוצגה כפוסטר בכנס האגודה הישראלית לחקר התחבורה 2026. הפוסטר מציג את מסגרת הדגימה הכללית; הגרסה שיושמה בארבעת המטרופולינים מרחיבה אותה עם מרכזיות לפי זמן נסיעה ומרחק ובחירה לפי אזורי תנועה, מכווננת לכבישים מטרופוליניים.",
                poster_authors: "ד\"ר גולן בן דור, אינג׳ מרכוס סניוק, ד\"ר עדו קליין — משרד התחבורה · פרופ׳ שלמה בכור — הטכניון",
                poster_button: "צפייה בפוסטר בגודל מלא",

                impact_title: "למה זה חשוב",
                impact_text: "התוצר הוא הצעה לסקר שניתן לבדוק: מדוע נבחרו המיקומים, כיצד המדגם מפוזר ואילו אילוצים יושמו. הגופים המקצועיים יכולים לבחון אותה מול תנאי השטח והמשאבים הזמינים לפני איסוף הספירות לתיקוף המודל.",
            },

            stats: {
                metros_value: "4",
                metros_label: "מודלים מטרופוליניים",
                links_value: "3,551",
                links_label: "מקטעים אסטרטגיים כשירים",
                sample_value: "774",
                sample_label: "נקודות ספירה נבחרו",
                rate_value: "כ-22%",
                rate_label: "שיעור דגימה",
            },

            cta_heading: "רוצים מתודולוגיה כזו מאחורי החלטות התחבורה שלכם?",
            cta_button: "צרו קשר",
        },
        transit_article: {
            title: "סקרי נוסעים בתחבורה ציבורית",
            subtitle: "תחנות רכבת / סקרי אוטובוס",
            hero_text: "סקרי נוסעים מראים מי נוסע, מאיפה ולמה. הם היו מפוזרים בקבצים שכל קבלן בנה אחרת. איחדתי אותם לפורמט אחד ובניתי מעליו שני אתרים ציבוריים.",
            stats: {
                stations_value: "32", stations_label: "תחנות רכבת שנסקרו",
                rail_value: "26,640", rail_label: "שאלוני רכבת",
                trips_value: "20,618", trips_label: "נסיעות אוטובוס בגוש דן",
                bus_value: "221,642", bus_label: "שאלוני אוטובוס בגוש דן",
            },
            project_team: "העבודה",
            project_team_desc: "קבלנים ביצעו את עבודת השטח עבור רשויות התחבורה, ובהן נתיבי איילון. החלק שלי מתחיל כשהקבצים מגיעים: פורמט הנתונים המשותף, ההמרה והבקרה, ושני האתרים.",
            blog_section: {
                title: "מקבצים מפוזרים למפה שכל אחד יכול לפתוח",
                intro: "סקר שימושי רק אם גם מי שבא אחריך יכול לקרוא אותו. שמות העמודות, קודי התחנות ומבנה הקבצים השתנו מסקר לסקר, ולכן כל שאלה חדשה התחילה בשבועות של ניקוי נתונים.",
                how_title: "איך זה עובד",
                how_p1: "כל סקר מומר לאותה מערכת טבלאות, עם אותם שמות לתחנות, לקווים, לנסיעות ולשאלונים.",
                how_p2: "בדיקות משוות את הטבלאות זו לזו ולקובצי המקור. מה שאין לו הסבר מדווח, ולא מתוקן בשקט.",
                how_p3: "ברכבת, לכל תחנה שנסקרה יש עמוד משלה: כמה עלו, באיזו שעה ומאיפה הגיעו.",
                how_p4: "באוטובוסים, הספירות בכל תחנה מראות כמה נוסעים היו באוטובוס בכל רחוב לאורך המסלול.",
                map_title: "שני סקרים שאפשר לסובב",
                map_desc: "שתי הסצנות מצוירות מהנתונים של האתרים עצמם. גררו כדי לסובב, או הצביעו על תחנה או על רחוב.",
                impact_title: "למה זה חשוב",
                impact_text: "מתכננים, חוקרים והציבור מסתכלים עכשיו על אותם מספרים, באותו מקום, בלי לבקש קודם קובץ.",
            },
            project_quote: "נתונים שרק הבעלים שלהם יודע לקרוא הם עדיין לא עדות.",
            cta_button: "צרו קשר",
        },
        brt_article: {
            title: "ניתוח פרוזדור BRT — מבוסס Replan",
            subtitle: "ישראל · נתיבי איילון · BRT",
            hero_text: "ניתוח ביקושים ומעבר בין אמצעי תחבורה ברמת הפרוזדור, בתוך הארגון — לפני כל החלטת תשתית. סימולציה מבוססת סוכנים של פרוזדור ה-BRT של הקו הוורוד, בשיתוף Replan ונתיבי איילון.",

            back_to_portfolio: "חזרה לתיק העבודות",
            project_team: "השותפות",
            project_team_desc: "פרויקט משותף עם Replan (replan.city) ונתיבי איילון: הכנסת יכולת סימולציה מבוססת סוכנים ברמת הפרוזדור אל תוך הארגון, כך שמתכננים יכולים לבחון תרחישי BRT על פרוזדור הקו הוורוד לפני התחייבות לתשתית.",
            project_quote: "החלטת BRT מעצבת פרוזדור לעשרות שנים. לסמלץ אותה קודם — בתוך הארגון, בתוך ימים — זה הביטוח הזול ביותר שגוף תכנון יכול לקנות.",
            fresh_insights: "מקרה בוחן",

            highlights: {
                h1_title: "ברמת הפרוזדור",
                h1_desc: "לא תחזית אזורית של קופסה שחורה — מבט ממוקד וברזולוציה גבוהה על פרוזדור אחד: ביקושים, עליות נוסעים, זמני נסיעה, תחנה אחר תחנה.",
                h2_title: "מעבר בין אמצעים",
                h2_desc: "כל נוסע מסומלץ בוחר בין רכב פרטי, אוטובוס ו-BRT. הפלט הוא המספר שחשוב באמת: כמה נהגים באמת עוברים.",
                h3_title: "בתוך הארגון",
                h3_desc: "הניתוח רץ בתוך הארגון — תרחישים נבחנים בתוך ימים, לא נרכשים בחודשים, לפני כל החלטת תשתית.",
            },

            blog_section: {
                title: "בוחנים את הקו הוורוד לפני שהוא נבנה",
                intro: "מערכת BRT מבטיחה ביצועים של רכבת קלה בשבריר מהעלות — אבל רק אם תכנון הפרוזדור באמת מוציא נהגים מהרכב הפרטי. יחד עם Replan ונתיבי איילון, אנחנו מריצים סימולציות מבוססות סוכנים של פרוזדור ה-BRT של הקו הוורוד כדי לענות על השאלה הזו לפני שנצבע ולו נתיב אחד.",

                how_title: "איך זה עובד",
                how_p1: "פרוזדור הקו הוורוד ממודל בפלטפורמת הסימולציה של Replan — רשת, תחנות, נתיבים ייעודיים והעדפה ברמזורים — לצד תרחיש בסיס מכויל של התנועה כיום.",
                how_p2: "אוכלוסייה סינתטית של סוכנים, לכל אחד סדר יום פעילויות משלו, נעה בפרוזדור. כל סוכן בוחר אמצעי ומסלול — רכב פרטי, אוטובוס או BRT — בתגובה לזמני נסיעה, תדירות שירות וגודש.",
                how_p3: "התרחישים מושווים ראש בראש מול תרחיש הבסיס: ביקושים ברמת הפרוזדור, פרופילי עליית נוסעים, חיסכון בזמני נסיעה, והמעבר מרכב פרטי לשירות ה-BRT החדש.",
                how_p4: "התוצאות מתקבלות בתוך ימים, לא חודשים — בהרצה בתוך הארגון, כך שאפשר לשפר ולדייק את תכנון הפרוזדור לפני שכל החלטת תשתית ננעלת.",

                partner_title: "מבוסס Replan",
                partner_text: "הניתוח רץ על פלטפורמת הסימולציה בענן של Replan — שנבנתה במיוחד לבחינת תרחישי תחבורה ציבורית במידול מבוסס סוכנים. השותפות מכניסה יכולת שבעבר דרשה מחקרי ייעוץ של חודשים ישירות אל תוך גוף התכנון.",
                partner_link_label: "בקרו ב-replan.city",

                impact_title: "למה זה חשוב",
                impact_text: "פרוזדור BRT הוא התחייבות של עשרות שנים של שטח דרך, תקציב והון פוליטי. לקבל את תמונת הביקושים והמעבר בין האמצעים לפני שהתכנון ננעל, פירושו שהתשתית שנבנית היא התשתית שהפרוזדור באמת צריך.",

                video_title: "סימולציית הפרוזדור — תצוגה מקדימה",
                video_desc: "המחשה זמנית — ניתוח הפרוזדור המלא זמין לפי בקשה.",
            },

            cta_heading: "רוצים את ניתוח פרוזדור הקו הוורוד המלא?",
            cta_button: "בקשו מקרה בוחן",
        },
        cordon_article: {
            title: "סקר ספירות חיץ וחגורה הארצי 2026",
            subtitle: "שולחן עגול מודלים · תיקוף מודלים משותף",
            hero_text: "כך הובלתי את מתודולוגיית הסקר ותיאמתי את מיקומן של מאות תחנות ספירה בין רשויות התחבורה בישראל — נתיבי ישראל, נתיבי איילון וצוות תכנית אב לתחבורה ירושלים — ביצירת סקר ספירות התנועה הראשון בכיסוי ארצי מלא.",

            back_to_portfolio: "חזרה לתיק העבודות",
            project_team: "הפרויקט",
            project_team_desc: "מובל במסגרת \"שולחן עגול מודלים\" של משרד התחבורה — הפורום המנחה את חמשת המודלים האסטרטגיים של ישראל. כל קו ספירה וכל תחנה סוכמו במשותף עם נתיבי ישראל, נתיבי איילון וצוות תכנית אב לתחבורה, בתוך מסגרת GIS אחידה אחת. הובלתי את המתודולוגיה בשיתוף פעולה עם ד\"ר עדו קליין, אינג׳ מרכוס סניוק ופרופ׳ שלמה בכור.",
            project_quote: "חמישה מודלים, שלוש רשויות, מפה אחת. כל הסקר חי בקובץ GeoPackage משותף אחד שכל שותף בודק, מדייק ומבצע ממנו.",
            fresh_insights: "מקרה בוחן",

            blog_section: {
                title: "מפה אחידה אחת לתיקוף כל המודלים האסטרטגיים של ישראל",
                intro: "ספירות חיץ וחגורה הן הסטנדרט המוביל לתיקוף מודלים תחבורתיים: קווי מדידה אסטרטגיים משורטטים על רשת הדרכים, וכל כביש שחוצה אותם נספר. סקרים קודמים בישראל כיסו מטרופולין בודד. סקר 2026 הוא הראשון בכיסוי ארצי מלא — כל חמשת המודלים האסטרטגיים, מתודולוגיה אחת, מפה משותפת אחת. התפקיד שלי: להוביל את המתודולוגיה ולתאם עם כל השותפים היכן בדיוק תמוקם כל תחנת ספירה.",

                map_title: "מפת הסקר",
                map_desc: "28 קווי חיץ וחגורה, 355 תחנות ספירה, חמישה אזורי מודל. רחפו או הקישו על קו לפרטים, והשתמשו במקרא לסינון לפי אזור.",

                how_title: "איך המתודולוגיה עובדת",
                how_p1: "28 קווי חיץ וחגורה הוגדרו ביחס לגבולות המודלים המטרופוליניים והארצי — טבעות סגורות (\"חגורות\") סביב ערים ומטרופולינים, וקווים חוצים (\"חיצים\") לאורך מחסומים טבעיים או מלאכותיים.",
                how_p2: "כל כביש שחוצה קו הופך לתחנת ספירה. כל חצייה מועמדת נבחנה פרטנית — חציות מסופקות (דרכים מקומיות שוליות או חקלאיות) הוכרעו במפורש מול הרשות האחראית, עד להתכנסות ל-355 תחנות סופיות.",
                how_p3: "המפה המלאה — קווים, תחנות וגבולות מודלים — חיה בקובץ GeoPackage משותף אחד. כל רשות בדקה את אזורה, הזיזה או אישרה תחנות, והגרסה המוסכמת הפכה לתוכנית הביצוע המחייבת.",
                how_p4: "כללי תזמון קפדניים שומרים על עקביות הנתונים: כל קווי האזור נספרים בתוך חלון אחד של חודשיים, וכל קו בודד בתוך יום או יומיים — כך שאפשר באמת לבדוק איזון כניסות ויציאות.",

                coordination_title: "תיאום בין שלוש רשויות",
                coordination_text: "כל רשות — נתיבי ישראל (המודל הארצי), נתיבי איילון (מודלי תל אביב, חיפה ובאר שבע) וצוות תכנית אב לתחבורה (ירושלים) — מבצעת את הספירות בשטחה, עם הקבלנים והתקציב שלה. העבודה שלי הייתה לוודא שהביצוע המבוזר הזה מייצר מסד נתונים ארצי אחיד: מתודולוגיית מיקום תחנות סטנדרטית, מבנה נתוני GIS אחיד, סיווג רכבים משותף, כללי תזמון מסונכרנים, ומסלול הכרעה ברור לשולחן העגול עבור חפיפות ומחלוקות.",

                impact_title: "למה זה חשוב",
                impact_text: "מודלים תחבורתיים אסטרטגיים מניעים החלטות תשתית של מיליארדי שקלים — והם אמינים רק אם מתקפים אותם תקופתית מול המציאות. הסקר הזה יוצר את מסד הייחוס לתיקוף כל המודלים האסטרטגיים של ישראל במחזור מתואם אחד, שתוכנן לחזור אחת לשנתיים.",
            },

            map: {
                regions: {
                    national: "ארצי",
                    telaviv: "תל אביב",
                    haifa: "חיפה",
                    jerusalem: "ירושלים",
                    beersheva: "באר שבע",
                },
                type_cordon: "חגורה",
                type_screenline: "חיץ",
                stations: "תחנות",
                km: "ק\"מ",
                lines: "קווים",
                hint: "רחפו או הקישו על קו · לחצו על אזור לסינון",
                select_prompt: "בחרו קו במפה",
                total_label: "סך הכל בסקר",
                points_note: "414 נקודות ספירה ממופות כולל חלופות",
                aria: "מפה אינטראקטיבית של סקר ספירות החיץ והחגורה הארצי 2026",
                zoom_in: "התקרבות",
                zoom_out: "התרחקות",
                zoom_reset: "איפוס זום",
                zoom_hint: "גלגלו או צבטו לזום · גררו להזזה · הקישו על קו",
            },

            stats: {
                stations_value: "355",
                stations_label: "תחנות ספירה",
                lines_value: "28",
                lines_label: "קווי חיץ וחגורה",
                km_value: "2,112",
                km_label: "ק\"מ של קווים",
                models_value: "5",
                models_label: "מודלים אסטרטגיים",
            },

            cta_heading: "צריכים הובלת מתודולוגיה בין מספר גופים?",
            cta_button: "צרו קשר",
        },
        related_work: {
            heading: "עוד מקרי בוחן",
            transit_title: "סקרי נוסעים בתחבורה ציבורית",
            transit_desc: "סקרי רכבת ואוטובוס בפורמט אחד, פתוחים לכולם.",
            cordon_title: "סקר חיץ וחגורה ארצי",
            cordon_desc: "תיאום 355 תחנות ספירה בין שלוש רשויות תחבורה.",
            jerusalem_title: "מחקר אגרת גודש בירושלים",
            jerusalem_desc: "הערכת מדיניות מבוססת סימולציה באמצעות MATSim.",
            google_title: "מפת בסיס דיגיטלית לרשת הכבישים",
            google_desc: "מערכת AI-Native למדידת זמני נסיעה ארצית.",
            beersheva_title: "אימות מודל באר שבע",
            beersheva_desc: "מערכת שחזור ואימות AI-Native.",
            counts_title: "תכנון מדגם ספירות תנועה",
            counts_desc: "מתודולוגיית דגימה מבוססת מרכזיות, הוצגה בכנס ISTRC 2026.",
            brt_title: "ניתוח פרוזדור BRT",
            brt_desc: "סימולציית פרוזדור הקו הוורוד מבוססת סוכנים, מבוססת Replan.",
        },
        work_index: {
            title: "מקרי בוחן ופרויקטים",
            subtitle: "מחקר וייעוץ בסימולציית ניידות עירונית",
            description: "מסקרי תנועה ארציים ועד תוכנה בשימוש מעשי: השאלה, השיטה והעדויות שמאחורי פרויקטי מחקר התחבורה ופיתוח ה־AI שלי.",
            back_home: "חזרה לדף הבית",
            featured: "מומלץ",
            view_project: "לצפייה בפרויקט",
            categories: {
                simulation: "סימולציה",
                analytics: "אנליטיקה",
                policy: "מדיניות",
                ai: "בינה מלאכותית"
            },
            projects: {
                transit: {
                    title: "סקרי נוסעים בתחבורה ציבורית",
                    desc: "סקרי תחנות רכבת ואוטובוסים שאוחדו לפורמט אחד, עם שני אתרים ציבוריים לכל תחנה וכל קו.",
                    tags: ["נתוני סקרים", "תקני נתונים", "אתרים ציבוריים"],
                    status: "פעיל"
                },
                jerusalem: {
                    title: "מחקר אגרת גודש בירושלים",
                    desc: "הערכה מבוססת סוכנים של אגרות גודש ורכבים אוטונומיים שיתופיים והשפעתם על ניידות עירונית באמצעות סימולציית MATSim.",
                    tags: ["MATSim", "הערכת מדיניות", "אגרת גודש"],
                    status: "פורסם 2024"
                },
                google: {
                    title: "מפת בסיס דיגיטלית לרשת הכבישים",
                    desc: "מערכת ליצירה ולאימות של מפות בסיס לרשתות כבישים בארבעה מטרופולינים, התומכת במדידות זמני הנסיעה של משרד התחבורה.",
                    tags: ["GIS", "אימות רשתות", "פיתוח עם AI"],
                    status: "פרויקט פעיל"
                },
                beersheva: {
                    title: "אימות מודל באר שבע",
                    desc: "שחזור עיוור ריגורוזי של מודל תנועה מטרופוליני לאימות שלמות הסימולציה לאישור ממשלתי.",
                    tags: ["אימות מודל", "בקרת איכות", "ממשלה"],
                    status: "הושלם"
                },
                counts: {
                    title: "תכנון מדגם ספירות תנועה",
                    desc: "מתודולוגיה מבוססת מרכזיות שבוחרת היכן למקם ספירות תנועה לאימות ארבעת המודלים האסטרטגיים המטרופוליניים של ישראל. הוצגה בכנס ISTRC 2026.",
                    tags: ["מדע רשתות", "תכנון מדגם", "אימות מודל"],
                    status: "ISTRC 2026"
                },
                brt: {
                    title: "ניתוח פרוזדור BRT — הקו הוורוד",
                    desc: "סימולציה מבוססת סוכנים של פרוזדור ה-BRT של הקו הוורוד עם Replan ונתיבי איילון. ניתוח ביקושים ומעבר בין אמצעי תחבורה ברמת הפרוזדור, בתוך הארגון — לפני כל החלטת תשתית.",
                    tags: ["BRT", "סימולציה מבוססת סוכנים", "Replan"],
                    status: "בתהליך"
                },
                cordon: {
                    title: "סקר ספירות חיץ וחגורה ארצי 2026",
                    desc: "סקר ספירות התנועה הארצי הראשון בכיסוי מלא לתיקוף המשותף של חמשת המודלים האסטרטגיים של ישראל — 28 קווים, 355 תחנות, מתודולוגיית GIS אחידה אחת בין שלוש רשויות תחבורה.",
                    tags: ["GIS", "מתודולוגיה", "תיאום בין-ארגוני"],
                    status: "בביצוע · 2026"
                },
                ai_workflows: {
                    title: "תהליכי סימולציה מועצמי AI",
                    desc: "פיתוח מבוסס בינה מלאכותית באמצעות Claude, Gemini ו-Codex להאצת תהליכי סימולציה ואוטומציה של SQL מרחבי.",
                    tags: ["AI", "אוטומציה", "אופטימיזציית תהליכים"],
                    status: "פעיל"
                }
            }
        }
    },
};
