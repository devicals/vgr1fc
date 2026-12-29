window.SOLARIS_CONFIG = {
    remote: {
        endpoint: "https://devicals-api.3rr0r-d3v.workers.dev/content/",
        id: "surn"
    },
    sources: [
        {
            id: "src-nasa-fact",
            code: "SRC-01",
            title: "Voyager Mission Fact Sheet",
            author: "NASA Jet Propulsion Laboratory",
            year: "1990 / 2026",
            url: "https://science.nasa.gov/mission/voyager/fact-sheet/"
        },
        {
            id: "src-pia00343",
            code: "SRC-02",
            title: "PIA00343: Jupiter (Voyager 1 / USGS)",
            author: "NASA JPL Photojournal",
            year: "1979 / 1998",
            url: "https://photojournal.jpl.nasa.gov/catalog/PIA00343"
        },
        {
            id: "src-nasa-30yr",
            code: "SRC-03",
            title: "Pioneering NASA Spacecraft Mark Thirty Years of Flight",
            author: "NASA Jet Propulsion Laboratory",
            year: "2007",
            url: "https://science.nasa.gov/mission/voyager/"
        },
        {
            id: "src-pia00335",
            code: "SRC-04",
            title: "PIA00335: Full-Disk Color Image of Crescent Saturn",
            author: "NASA JPL Photojournal",
            year: "1980 / 1996",
            url: "https://photojournal.jpl.nasa.gov/catalog/PIA00335"
        },
        {
            id: "src-pia00451",
            code: "SRC-05",
            title: "PIA00451: Solar System Portrait — 60 Frame Mosaic",
            author: "NASA JPL Photojournal",
            year: "1990 / 1996",
            url: "https://photojournal.jpl.nasa.gov/catalog/PIA00451"
        },
        {
            id: "src-pia00452",
            code: "SRC-06",
            title: "PIA00452: Solar System Portrait — Earth as 'Pale Blue Dot'",
            author: "NASA JPL Photojournal",
            year: "1990 / 1996",
            url: "https://photojournal.jpl.nasa.gov/catalog/PIA00452"
        },
        {
            id: "src-sagan-pbd",
            code: "SRC-07",
            title: "Pale Blue Dot: A Vision of the Human Future in Space",
            author: "Carl Sagan (The Planetary Society)",
            year: "1994",
            url: "https://www.planetary.org/worlds/pale-blue-dot"
        },
        {
            id: "src-jpl-ism",
            code: "SRC-08",
            title: "NASA Spacecraft Embarks on Historic Journey Into Interstellar Space",
            author: "NASA JPL News Release",
            year: "2013",
            url: "https://www.jpl.nasa.gov/news/nasa-spacecraft-embarks-on-historic-journey-into-interstellar-space/"
        },
        {
            id: "src-nasa-1ld",
            code: "SRC-09",
            title: "NASA's Voyager 1 Makes History Reaching One Light-Day From Earth (Release 26-098)",
            author: "NASA Headquarters & JPL",
            year: "2026",
            url: "https://science.nasa.gov/mission/voyager/voyager-1/"
        }
    ],
    milestones: [
        {
            id: "launch",
            shortLabel: "1977 Launch",
            yearLabel: "1977",
            yearNum: 1977.68,
            title: "Cape Canaveral Launch",
            date: "Sept 5, 1977 (12:56 UTC)",
            distance: "1.00 AU (149.6M km)",
            au: 1.0,
            lightTime: "00h 00m 00s",
            lightMinutes: 0,
            catalog: "KSC-77PC-456",
            credit: "NASA KSC",
            x: 295,
            y: 620,
            labelAbove: true,
            image: "https://upload.wikimedia.org/wikipedia/commons/c/c6/Titan_3E_with_Voyager_1.jpg",
            imageCaption: "Voyager 1 liftoff aboard Titan IIIE/Centaur-6, LC-41.",
            quotes: [
                {
                    sourceId: "src-nasa-fact",
                    speaker: "NASA / JPL Voyager Fact Sheet",
                    text: "From the NASA Kennedy Space Center at Cape Canaveral, Florida, Voyager 2 was launched first, on August 20, 1977; Voyager 1 was launched on a faster, shorter trajectory on September 5, 1977. Both spacecraft were delivered to space aboard Titan-Centaur expendable rockets."
                },
                {
                    sourceId: "src-nasa-fact",
                    speaker: "NASA / JPL Voyager Fact Sheet",
                    text: "The spacecraft are controlled and their data returned through the Deep Space Network (DSN), a global spacecraft tracking system operated by JPL for NASA."
                }
            ]
        },
        {
            id: "jupiter",
            shortLabel: "1979 Jupiter",
            yearLabel: "1979",
            yearNum: 1979.17,
            title: "Jupiter & Io Flyby",
            date: "March 5, 1979 (12:05 UTC)",
            distance: "5.20 AU (778M km)",
            au: 5.2,
            lightTime: "00h 37m 40s",
            lightMinutes: 37.7,
            catalog: "PIA00343",
            credit: "NASA, JPL & USGS",
            x: 410,
            y: 530,
            labelAbove: true,
            image: "https://upload.wikimedia.org/wikipedia/commons/e/e2/Jupiter.jpg",
            imageCaption: "Jupiter global mosaic captured by Voyager 1, 1979.",
            quotes: [
                {
                    sourceId: "src-pia00343",
                    speaker: "NASA / JPL Photojournal (PIA00343)",
                    text: "This processed color image of Jupiter was produced in 1990 by the U.S. Geological Survey from a Voyager image captured in 1979. Zones of light-colored, ascending clouds alternate with bands of dark, descending clouds."
                },
                {
                    sourceId: "src-nasa-30yr",
                    speaker: "NASA / JPL Mission Archive",
                    text: "The spacecraft revealed Jupiter's turbulent atmosphere, which includes dozens of interacting hurricane-like storm systems, and erupting volcanos on Jupiter's moon Io."
                }
            ]
        },
        {
            id: "saturn",
            shortLabel: "1980 Saturn",
            yearLabel: "1980",
            yearNum: 1980.86,
            title: "Saturn & Titan Flyby",
            date: "Nov 12, 1980 (23:46 UTC)",
            distance: "9.54 AU (1.43B km)",
            au: 9.54,
            lightTime: "01h 25m 00s",
            lightMinutes: 85.0,
            catalog: "PIA00335",
            credit: "NASA & JPL",
            x: 575,
            y: 515,
            labelAbove: false,
            image: "https://upload.wikimedia.org/wikipedia/commons/d/d3/Full-disk_Color_Image_of_Crescent_Saturn_with_Rings_and_Ring_Shadows.jpg",
            imageCaption: "Departing crescent Saturn and rings, 5.3M km, Nov. 16, 1980.",
            quotes: [
                {
                    sourceId: "src-pia00335",
                    speaker: "NASA / JPL Photojournal (PIA00335)",
                    text: "Voyager 1 image of Saturn and its ring taken Nov. 16, 1980 four days after closest approach to Saturn, from a distance of 5,300,000 km (3,300,000 miles). This viewing geometry, which shows Saturn as a crescent, is never achieved from Earth."
                },
                {
                    sourceId: "src-pia00335",
                    speaker: "NASA / JPL Photojournal (PIA00335)",
                    text: "The translucent nature of the rings is apparent where Saturn can be seen through parts of the rings. Other parts of the rings are so dense with orbiting ice particles that almost no sunlight shines through them and a shadow is cast onto the yellowish cloud tops of Saturn, which in turn, casts a shadow across the rings at right."
                }
            ]
        },
        {
            id: "family-portrait",
            shortLabel: "1990 Portrait",
            yearLabel: "1990",
            yearNum: 1990.12,
            title: "Solar System Family Portrait",
            date: "Feb 14, 1990 (04:48 UTC)",
            distance: "40.11 AU (6.00B km)",
            au: 40.11,
            lightTime: "05h 35m 00s",
            lightMinutes: 335.0,
            catalog: "PIA00451",
            credit: "NASA & JPL",
            x: 995,
            y: 332,
            labelAbove: true,
            image: "https://d2pn8kiwq2w21t.cloudfront.net/original_images/jpegPIA00451.jpg",
            imageCaption: "60-frame Solar System mosaic looking back toward the Sun.",
            quotes: [
                {
                    sourceId: "src-pia00451",
                    speaker: "NASA / JPL Photojournal (PIA00451)",
                    text: "The cameras of Voyager 1 on Feb. 14, 1990, pointed back toward the sun and took a series of pictures of the sun and the planets, making the first ever \"portrait\" of our solar system as seen from the outside."
                },
                {
                    sourceId: "src-pia00451",
                    speaker: "NASA / JPL Photojournal (PIA00451)",
                    text: "In the course of taking this mosaic consisting of a total of 60 frames, Voyager 1 made several images of the inner solar system from a distance of approximately 4 billion miles and about 32 degrees above the ecliptic plane."
                }
            ]
        },
        {
            id: "pale-blue-dot",
            shortLabel: "1990 Blue Dot",
            yearLabel: "1990",
            yearNum: 1990.13,
            title: "Pale Blue Dot",
            date: "Feb 14, 1990 (04:48 UTC)",
            distance: "40.50 AU (6.05B km)",
            au: 40.5,
            lightTime: "05h 36m 00s",
            lightMinutes: 336.0,
            catalog: "PIA00452",
            credit: "NASA & JPL",
            x: 1095,
            y: 294,
            labelAbove: false,
            image: "https://upload.wikimedia.org/wikipedia/commons/7/73/Pale_Blue_Dot.png",
            imageCaption: "Earth captured as a 0.12-pixel speck in scattered sunlight.",
            quotes: [
                {
                    sourceId: "src-pia00452",
                    speaker: "NASA / JPL Photojournal (PIA00452)",
                    text: "This narrow-angle color image of the Earth, dubbed 'Pale Blue Dot', is a part of the first ever 'portrait' of the solar system taken by Voyager 1. From Voyager's great distance Earth is a mere point of light, less than the size of a picture element even in the narrow-angle camera. Earth was a crescent only 0.12 pixel in size."
                },
                {
                    sourceId: "src-sagan-pbd",
                    speaker: "Carl Sagan, Pale Blue Dot (1994)",
                    text: "Look again at that dot. That's here. That's home. That's us. On it everyone you love, everyone you know, everyone you ever heard of, every human being who ever was, lived out their lives."
                },
                {
                    sourceId: "src-sagan-pbd",
                    speaker: "Carl Sagan, Pale Blue Dot (1994)",
                    text: "The Earth is a very small stage in a vast cosmic arena."
                }
            ]
        },
        {
            id: "heliopause",
            shortLabel: "2012 Heliopause",
            yearLabel: "2012",
            yearNum: 2012.65,
            title: "Heliopause Crossing",
            date: "Aug 25, 2012",
            distance: "121.6 AU (18.2B km)",
            au: 121.6,
            lightTime: "16h 52m 00s",
            lightMinutes: 1012.0,
            catalog: "PIA17462",
            credit: "NASA / JPL-Caltech",
            x: 1378,
            y: 194,
            labelAbove: true,
            image: "https://d2pn8kiwq2w21t.cloudfront.net/images/imagesvoyager20130912pia17462-640.width-1024.jpg",
            imageCaption: "Voyager 1 crossing the heliopause into interstellar plasma.",
            quotes: [
                {
                    sourceId: "src-jpl-ism",
                    speaker: "NASA / JPL Press Release (Sept. 12, 2013)",
                    text: "NASA's Voyager 1 spacecraft officially is the first human-made object to venture into interstellar space. The 36-year-old probe is about 12 billion miles (19 billion kilometers) from our sun."
                },
                {
                    sourceId: "src-jpl-ism",
                    speaker: "Dr. Ed Stone, Voyager Project Scientist",
                    text: "\"Now that we have new, key data, we believe this is mankind's historic leap into interstellar space,\" said Ed Stone, Voyager project scientist based at the California Institute of Technology, Pasadena. \"The Voyager team needed time to analyze those observations and make sense of them. But we can now answer the question we've all been asking — 'Are we there yet?' Yes, we are.\""
                }
            ]
        },
        {
            id: "interstellar-2026",
            shortLabel: "2026 Light-Day",
            yearLabel: "2026",
            yearNum: 2026.88,
            title: "One Light-Day Out",
            date: "Nov 18, 2026 (10:16 UTC)",
            distance: "173.0 AU (25.9B km)",
            au: 173.02,
            lightTime: "24h 00m 00s",
            lightMinutes: 1440.0,
            catalog: "REL-26-098",
            credit: "NASA / JPL-Caltech",
            x: 1612,
            y: 112,
            labelAbove: false,
            image: "https://upload.wikimedia.org/wikipedia/commons/6/60/Voyager_spacecraft_model.png",
            imageCaption: "Voyager spacecraft configuration, 49+ years in flight.",
            quotes: [
                {
                    sourceId: "src-nasa-1ld",
                    speaker: "NASA Release 26-098 (Nov. 19, 2026)",
                    text: "NASA's Voyager 1 probe, humanity's farthest-flying spacecraft, has reached one light-day from Earth, after more than 49 years of constant travel. A light-day is the distance light travels in 24 hours, equaling about 16.1 billion miles (25.9 billion kilometers)."
                },
                {
                    sourceId: "src-nasa-1ld",
                    speaker: "NASA Science, Voyager Interstellar Mission",
                    text: "They each carry a golden record containing sounds and images from our planet, acting as ambassadors for humanity as they journey into the unknown."
                }
            ]
        }
    ]
};