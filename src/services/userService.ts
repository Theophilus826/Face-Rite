
import API from "../features/Api";

export interface SearchUser {
  _id: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  avatar?: string;
}

const requestUserSearch = (search: string) =>
  API.get("/users/search", {
    params: { q: search },
  });

export const userService = {
  searchUsers: requestUserSearch,

  searchRegisteredUsers: async (search: string): Promise<SearchUser[]> => {
    const response = await requestUserSearch(search);
    const users = response.data?.users;

    if (!Array.isArray(users)) {
      throw new Error("Invalid user search response.");
    }

    return users as SearchUser[];
  },
};
