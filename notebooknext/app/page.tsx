import Image from "next/image";

export default function Home() {
  return (
    <div>
        <div>
          <img src="/pocket-notebook-logo.svg" alt="Pocket Notebook Logo" />
          <h2> Pocket Notebook </h2>

          <h1>Log in</h1>
          <h3>Your notes, on every device.</h3>

          <form>
            <label> Email</label>
            <input type="email" placeholder="Enter your email" />

            <label> Password</label>
            <input type="password" placeholder="Enter your password" />

            <button type="submit">Log in</button>
          </form>
          <p> No account yet? <a>Create one</a></p>
        </div>
    </div>
  );
}
