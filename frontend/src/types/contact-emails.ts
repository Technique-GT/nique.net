export interface Staff {
    name: string;
    email: string;
    role: string;
}

export const niqueStaff = {
    editor: {
        name: "Kingston Barber",
        email: "editor@nique.net",
        role: "Editor-in-Chief",
    },
    managing: {
        name: "Parker Avery",
        email: "managing.editor@nique.net",
        role: "Managing Editor",
    },
    news: {
        name: "Haris Rashli",
        email: "news@nique.net",
        role: "News Editor",
    },
    opinions: {
        name: "Madison Winston",
        email: "opinions@nique.net",
        role: "Opinions Editor",
    },
    life: {
        name: "Katherine Sanders",
        email: "life@nique.net",
        role: "Life Editor",
    },
    entertainment: {
        name: "Jenna Guiher",
        email: "entertainment@nique.net",
        role: "Entertainment Editor",
    },
    sports: {
        name: "Michael London",
        email: "sports@nique.net",
        role: "Sports Editor",
    },
    photography: {
        name: "Anika Nallur",
        email: "photo@nique.net",
        role: "Photography Editor",
    },
    online: {
        name: "Erica Yun",
        email: "online@nique.net",
        role: "Online Editor",
    },
    media: {
        name: "Audrey Bewley",
        email: "media@nique.net",
        role: "Media Editor",
    },
    website: {
        name: "Saanvi Tatipalli",
        email: "website@nique.net",
        role: "Website Editor",
    },
} satisfies Record<string, Staff>;

export const gtStaff = {
    director: {
        name: "Mac Pitts",
        email: "macpitts@gatech.edu",
        role: "Director of Student Media",
    },
} satisfies Record<string, Staff>;

export const general = {
    tips: "tips@nique.net",
    ads: "ads@nique.net",
    hello: "hello@nique.net",
    board: "edboard@nique.net",
};
