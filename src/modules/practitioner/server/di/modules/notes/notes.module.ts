import type { TypedContainer } from "@evyweb/ioctopus";
import { acceptNoteUseCase, addItemUseCase, analyzeNoteUseCase, getConversationUseCase, getNoteUseCase, getStayNoteUseCase, saveDraftUseCase, startNoteUseCase, updateItemUseCase } from "../../../application/notes";
import { VisitEncountersGraphqlService } from "../../../infrastructure/encounters";
import { NotesHttpService } from "../../../infrastructure/notes";
import type { PractitionerRegistry } from "../../types";

export function registerNotesModule(container: TypedContainer<PractitionerRegistry>) {
  container.bind("NotesService").toClass(NotesHttpService);
  container.bind("VisitEncountersService").toClass(VisitEncountersGraphqlService, ["GraphQLClient"]);
  container.bind("GetNote").toHigherOrderFunction(getNoteUseCase, ["NotesService"]);
  container.bind("GetStayNote").toHigherOrderFunction(getStayNoteUseCase, ["NotesService"]);
  container.bind("GetConversation").toHigherOrderFunction(getConversationUseCase, ["NotesService"]);
  container.bind("StartNote").toHigherOrderFunction(startNoteUseCase, ["NotesService", "VisitEncountersService"]);
  container.bind("SaveDraft").toHigherOrderFunction(saveDraftUseCase, ["NotesService"]);
  container.bind("AddItem").toHigherOrderFunction(addItemUseCase, ["NotesService"]);
  container.bind("UpdateItem").toHigherOrderFunction(updateItemUseCase, ["NotesService"]);
  container.bind("AnalyzeNote").toHigherOrderFunction(analyzeNoteUseCase, ["NotesService"]);
  container.bind("AcceptNote").toHigherOrderFunction(acceptNoteUseCase, ["NotesService"]);
}
