import NextAuth from "next-auth";

export const { handlers, signIn, signOut, auth } = NextAuth((request) => {
  return {
    providers: [],
    strategy: "database",
  };
});
