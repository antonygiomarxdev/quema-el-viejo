// Cada nota de cambio sale tal como se escribió, sin el código del commit.
const indent = (text) => text.trim().split("\n").join("\n  ");

export default {
  getReleaseLine: async (changeset) => `- ${indent(changeset.summary)}`,
  getDependencyReleaseLine: async () => "",
};
