// models.mjs

function Theme(id, name) {
  this.id = id;
  this.name = name;
}

function Background(id, themeId, imageKey, fieldsCount, layoutKey) {
  this.id = id;
  this.themeId = themeId;
  this.imageKey = imageKey;
  this.fieldsCount = fieldsCount ?? 1;
  this.layoutKey = layoutKey;
}

function Template(id, themeId, title, description = null) {
  this.id = id;
  this.themeId = themeId;
  this.title = title;
  this.description = description;
}

function Wrap(
  id,
  authorId,
  authorName,
  themeId,
  title,
  visibility,
  derivedFromWrapId = null,
  derivedFromTitle = null,
  derivedFromAuthorName = null,
  createdAt = null
) {
  this.id = id;
  this.authorId = authorId;
  this.authorName = authorName;
  this.themeId = themeId;
  this.title = title;
  this.visibility = visibility;
  this.derivedFromWrapId = derivedFromWrapId;
  this.derivedFromTitle = derivedFromTitle;
  this.derivedFromAuthorName = derivedFromAuthorName;
  this.createdAt = createdAt;
}

function WrapPage(
  id,
  wrapId,
  pageIndex,
  backgroundId,
  t1 = null,
  t2 = null,
  t3 = null,
  imageKey = null,
  fieldsCount = 1,
  layoutKey = null
) {
  this.id = id;
  this.wrapId = wrapId;
  this.pageIndex = pageIndex;
  this.backgroundId = backgroundId;
  this.t1 = t1;
  this.t2 = t2;
  this.t3 = t3;
  this.imageKey = imageKey;
  this.fieldsCount = fieldsCount ?? 1;
  this.layoutKey = layoutKey;
}

export { Theme, Background, Template, Wrap, WrapPage };
