import express from "express";
import { PrismaClient } from "@prisma/client";
import cors from "cors";

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;

// **MEGOLDÁS: CORS beállítások**
const corsOptions = {
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type'],
  credentials: true
};

app.use(cors(corsOptions));  // CORS middleware

app.use(express.json());

// Tagok lekérése
app.get("/members", async (req, res) => {
    try {
        console.log("📥 /members endpoint meghívva");
        const members = await prisma.members.findMany({
            orderBy: {
                name: 'asc'
            }
        });
        
        console.log(`✅ ${members.length} tag betöltve`);
        
        // BigInt-eket átalakítjuk stringgé
        const serializedMembers = members.map(member => ({
            ...member,
            id: member.id.toString()
        }));
        
        res.json(serializedMembers);
    } catch (error) {
        console.error("❌ Hiba:", error);
        res.status(500).json({ 
            error: "Hiba a lekérdezés során.",
            details: error instanceof Error ? error.message : "Ismeretlen hiba"
        });
    }
});

// Egészség ellenőrzés
app.get("/health", (req, res) => {
    res.json({ 
        status: "OK", 
        message: "Backend fut",
        timestamp: new Date().toISOString()
    });
});

// Root endpoint
app.get("/", (req, res) => {
    res.json({
        message: "Bookclub Backend API",
        endpoints: {
            members: "/members",
            health: "/health"
        },
        cors: {
            allowed_origins: ["http://localhost:5173", "http://127.0.0.1:5173"]
        }
    });
});

app.listen(PORT, () => {
    console.log(`✅ Szerver fut: http://localhost:${PORT}`);
    console.log(`📊 Tagok endpoint: http://localhost:${PORT}/members`);
    console.log(`🏥 Health check: http://localhost:${PORT}/health`);
});