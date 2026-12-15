import jsonServer from "json-server";
import bcrypt from "bcryptjs";

const app = jsonServer.create();
const router = jsonServer.router("src/db.json");

app.use(jsonServer.defaults());
app.use(jsonServer.bodyParser);

// Migrate existing plain-text passwords into bcrypt hashes.
async function migratePasswords() {
    const users = router.db.get("users").value();

    for (const user of users) {
        if (user.password && !user.password.startsWith("$2")) {
            user.password = await bcrypt.hash(user.password, 12);
        }
    }

    router.db.write();
}

// REGISTER
app.post("/auth/register", async (req, res) => {
    try {
        const { name, age, phone, email, password } = req.body;

        if (!name || !age || !phone || !email || !password) {
            return res.status(400).json({
                message: "All fields are required."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters."
            });
        }

        const users = router.db.get("users").value();

        const exists = users.some(
            user =>
                user.email.toLowerCase() === email.toLowerCase() ||
                user.phone === phone
        );

        if (exists) {
            return res.status(409).json({
                message: "Email or phone already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const newUser = {
            name,
            age,
            phone,
            email,
            password: hashedPassword
        };

        router.db.get("users").push(newUser).write();

        res.status(201).json({
            user: {
                name,
                age,
                phone,
                email
            }
        });

    } catch (error) {
        res.status(500).json({ message: "Registration failed." });
    }
});

// LOGIN
app.post("/auth/login", async (req, res) => {
    try {
        const { id, password } = req.body;

        const users = router.db.get("users").value();

        const user = users.find(u =>
            u.email.toLowerCase() === id.toLowerCase() ||
            u.phone === id
        );

        if (!user) {
            return res.status(401).json({
                message: "Invalid email/phone or password."
            });
        }

        const validPassword = await bcrypt.compare(
            password,
            user.password
        );

        if (!validPassword) {
            return res.status(401).json({
                message: "Invalid email/phone or password."
            });
        }

        res.json({
            user: {
                name: user.name,
                age: user.age,
                phone: user.phone,
                email: user.email
            }
        });

    } catch (error) {
        res.status(500).json({ message: "Login failed." });
    }
});

// Prevent direct access to user records and password hashes.
app.use("/users", (req, res) => {
    res.status(404).json({ message: "Route not available." });
});

// Other JSON Server routes, including userData.
app.use(router);

const PORT = process.env.PORT || 3001;

migratePasswords().then(() => {
    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Secure backend running on port ${PORT}`);
    });
});