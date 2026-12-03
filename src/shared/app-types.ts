export type RequestQueryType = {
  id?: string;
  query?: string;
};

export type PageType<T> = {
  data: T[];
  total: number;
  skip: number;
  limit: number;
};
