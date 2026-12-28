// Each note comes out exactly as written, without the commit hash.
const indent = (text) => text.trim().split("\n").join("\n  ");

export default {
  getReleaseLine: async (changeset) => `- ${indent(changeset.summary)}`,
  getDependencyReleaseLine: async () => "",
};
