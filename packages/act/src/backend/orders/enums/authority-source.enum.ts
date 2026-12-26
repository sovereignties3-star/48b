export enum AuthoritySource {
  /**
   * Authority derived from the President's role as Commander in Chief under Article II.
   * This source represents the highest level of constitutional authority for military-related directives.
   */
  ARTICLE_II_COMMANDER_IN_CHIEF = 'ARTICLE_II_COMMANDER_IN_CHIEF',

  /**
   * Authority derived from the President's constitutional responsibility for foreign affairs.
   * This reflects the President's inherent power to conduct diplomacy and represent the nation.
   */
  ARTICLE_II_FOREIGN_AFFAIRS = 'ARTICLE_II_FOREIGN_AFFAIRS',

  /**
   * Authority derived from an express or implied delegation of power from Congress.
   * This represents actions taken pursuant to statutory authorization, placing the directive
   * within the framework of combined branch authority.
   */
  CONGRESSIONAL_DELEGATION = 'CONGRESSIONAL_DELEGATION',
}