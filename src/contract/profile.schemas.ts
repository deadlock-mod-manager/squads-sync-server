import { z } from "zod";

export const submissionTypeSchema = z.enum(["mod", "sound"]);
