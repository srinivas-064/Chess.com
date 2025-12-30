const path = require("path");
const { Chess } = require("chess.js");

const express = require("express");
const app = express();
const http = require("http");
const { Server } = require("socket.io");
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.resolve("./public")));
app.set("view engine", "ejs");

const chess = new Chess();
let players = {};
let currentPlayer = "w";

app.get("/", (req, res) => {
  res.render("index");
});

//

// io.on("connection",(socket) =>{
//     console.log("A new user", socket.id);
//     socket.on("user-message", msg =>{
//         console.log("A new user Message is ", msg);
//     })
//     const serverMsg = "hello srinivas";
//     socket.emit("server-message",serverMsg );
// })
// app.get('/',(req,res) =>{
//     res.sendFile("index.html");
// })

// app.get("/server", (req, res) => {
//     io.emit("server-message", "Message from server route");
//     res.send("Message sent");
// });

io.on("connection", (socket) => {
  console.log("A new user", socket.id);

  if (!players.white) {
    players.white = socket.id;
    socket.emit("playerRole", "w");
  } else if (!players.black) {
    players.black = socket.id;
    socket.emit("playerRole", "b");
  } else {
    socket.emit("spectatorRole");
  }

  socket.on("disconnect", () => {
    console.log("User disconnected", socket.id);

    if (socket.id === players.white) {
      delete players.white;
    } else if (socket.id === players.black) {
      delete players.black;
    } else {
      socket.emit("spectatorLeft");
    }
  });

  socket.on("move", (move) => {
    try {
      if (
        (chess.turn() === "w" && socket.id !== players.white) ||
        (chess.turn() === "b" && socket.id !== players.black)
      ) {
        return;
      }

      const result = chess.move(move);
      if (result) {
        currentPlayer = chess.turn();
        checkGameStatus();
        io.emit("move", move);
        io.emit("boardState", chess.fen());
      } else {
        console.log("Invalid move attempted:", move);
        socket.emit("invalidMove", move);
      }

    } catch (err) {
      console.log(err);
      socket.emit("invalidMove", move);
    }
  });

  const checkGameStatus = () => {
    if (chess.isCheckmate()) {
      io.emit("gameOver", {
        type: "checkmate",
        winner: chess.turn() === "w" ? "Black" : "White",
      });
    } else if (chess.isDraw()) {
      io.emit("gameOver", { type: "draw" });
    }
  };



});


server.listen(3000, () => console.log("Server is running on port 3000"));
